package com.jeememory.recall;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;

import androidx.core.app.NotificationCompat;

import org.json.JSONObject;

/**
 * THE one authoritative alarm audio controller. Owns the MediaPlayer (application gain only - the device volume is never touched),
 * the vibration, the wake lock, the audio focus and the adaptive engine. Runs as a foreground service so it survives the app being
 * swiped away, the screen being locked and Doze.
 */
public class MwAlarmService extends Service {
    static final String ACTION_START = "com.jeememory.recall.MW_START";
    static final String ACTION_STOP = "com.jeememory.recall.MW_STOP";
    static final String CHANNEL = "mw_alarm_channel";
    static final int NOTIF_ID = 9100;

    private static volatile MwAlarmService inst;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private MediaPlayer mp;
    private Vibrator vib;
    private PowerManager.WakeLock wl;
    private AudioManager am;
    private AudioFocusRequest focusReq;
    private MwEngine eng;
    private MwCfg cfg;
    private long realStart;
    private float scale = 1f;
    private boolean test = false, running = false, vibrating = false, stopping = false;
    private String sid = "";
    private String ringtoneUsed = MwRingtones.BUILTIN;

    private final Runnable tickRun = new Runnable() {
        @Override public void run() {
            if (!running) return;
            try { tick(); } catch (Exception e) { /* never let a tick kill the alarm */ }
            handler.postDelayed(this, 50);
        }
    };

    static boolean isActive() { MwAlarmService s = inst; return s != null && s.running; }

    static void signal(final String type) {
        final MwAlarmService s = inst;
        if (s == null || !s.running) return;
        s.handler.post(new Runnable() { @Override public void run() { if (s.eng != null) s.eng.signal(type, s.nowScaled()); } });
    }

    static void requestStop() {
        final MwAlarmService s = inst;
        if (s == null) return;
        s.handler.post(new Runnable() { @Override public void run() { s.stopAlarm(); } });
    }

    static JSONObject snapshot(Context ctx) {
        JSONObject o = new JSONObject();
        try {
            MwAlarmService s = inst;
            if (s == null || !s.running || s.eng == null) { o.put("active", false); return o; }
            o.put("active", true).put("sid", s.sid).put("test", s.test).put("state", s.eng.state)
                    .put("stateName", MwEngine.NAMES[Math.max(0, Math.min(4, s.eng.state))])
                    .put("gain", Math.round(s.eng.gain * 1000) / 1000.0).put("conf", Math.round(s.eng.conf))
                    .put("idleMs", s.eng.idleMs).put("elapsedMs", SystemClock.elapsedRealtime() - s.realStart)
                    .put("scale", s.scale).put("vibrating", s.vibrating).put("ringtone", s.ringtoneUsed)
                    .put("adaptive", s.cfg.adaptive).put("maxVol", s.cfg.maxVol);
        } catch (Exception e) { /* ignore */ }
        return o;
    }

    private long nowScaled() { return (long) ((SystemClock.elapsedRealtime() - realStart) * (double) scale); }

    @Override public IBinder onBind(Intent intent) { return null; }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        SharedPreferences p = MwScheduler.prefs(this);
        if (intent == null) {                                   // restarted by the system after being killed
            if (p.getBoolean("sess_active", false) && !running) {
                begin(p.getString("sess_sid", String.valueOf(System.currentTimeMillis())), p.getBoolean("sess_test", false), 1f);
                return START_STICKY;
            }
            stopSelf();
            return START_NOT_STICKY;
        }
        if (ACTION_STOP.equals(intent.getAction())) { if (running) stopAlarm(); else { stopSelf(); } return START_NOT_STICKY; }
        if (running) {                                          // duplicate start: never play two alarms
            return START_STICKY;
        }
        begin(intent.getStringExtra("sid") == null ? String.valueOf(System.currentTimeMillis()) : intent.getStringExtra("sid"),
                intent.getBooleanExtra("test", false), intent.getFloatExtra("scale", 1f));
        return START_STICKY;
    }

    private void begin(String sessionId, boolean isTest, float timeScale) {
        SharedPreferences p = MwScheduler.prefs(this);
        cfg = MwCfg.parse(p.getString("cfg", ""));
        sid = sessionId; test = isTest; scale = Math.max(1f, Math.min(20f, timeScale));
        stopping = false;
        try {
            Notification n = buildNotification();
            if (Build.VERSION.SDK_INT >= 29) startForeground(NOTIF_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
            else startForeground(NOTIF_ID, n);
        } catch (Exception e) {
            postFallbackNotification(this);
        }
        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            wl = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "nexora:morning-alarm");
            wl.acquire((cfg.failsafeMin + 5) * 60000L);
        } catch (Exception e) { /* optional */ }
        am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        try {
            if (cfg.liftMuted && am.getStreamVolume(AudioManager.STREAM_ALARM) == 0)
                am.setStreamVolume(AudioManager.STREAM_ALARM, Math.max(1, am.getStreamMaxVolume(AudioManager.STREAM_ALARM) / 2), 0);
        } catch (Exception e) { /* DND policy may refuse: ignore */ }
        requestFocus();

        realStart = SystemClock.elapsedRealtime();
        eng = new MwEngine(cfg, 0);
        // audio: chosen ringtone -> built-in loud -> device alarm tone; the engine decides the gain, never the system volume
        String[] chain = {cfg.ringtone, MwRingtones.BUILTIN, MwRingtones.SYSTEM};
        for (String id : chain) {
            try { mp = MwRingtones.open(this, id, eng.gain, true); ringtoneUsed = id; break; } catch (Exception e) { mp = null; }
        }
        if (mp != null) { try { mp.start(); } catch (Exception e) { mp = null; } }
        vib = getVibrator();
        running = true;
        inst = this;
        p.edit().putBoolean("sess_active", true).putString("sess_sid", sid).putLong("sess_start", System.currentTimeMillis()).putBoolean("sess_test", test).apply();
        handler.removeCallbacks(tickRun);
        handler.post(tickRun);
    }

    private void tick() {
        if (!running || stopping) return;
        float g = eng.tick(nowScaled());
        if (mp != null) { try { mp.setVolume(g, g); } catch (Exception e) { /* ignore */ } }
        boolean wantVibe = eng.wantsVibration();
        if (wantVibe && !vibrating) startVibe();
        else if (!wantVibe && vibrating) stopVibe();
        if (SystemClock.elapsedRealtime() - realStart > cfg.failsafeMin * 60000L) stopAlarm();   // battery/safety failsafe, configurable
    }

    private void stopAlarm() {
        if (stopping) return;
        stopping = true;
        stopVibe();
        final long t0 = SystemClock.elapsedRealtime();
        final float g0 = (eng != null) ? eng.gain : 0f;
        handler.removeCallbacks(tickRun);
        handler.post(new Runnable() {                          // short fade-out so the end is never abrupt
            @Override public void run() {
                float f = 1f - Math.min(1f, (SystemClock.elapsedRealtime() - t0) / 400f);
                if (mp != null) { try { mp.setVolume(g0 * f, g0 * f); } catch (Exception e) { /* ignore */ } }
                if (f > 0f) handler.postDelayed(this, 40); else finish();
            }
        });
    }

    private void finish() {
        running = false;
        try { if (mp != null) { mp.stop(); } } catch (Exception e) { /* ignore */ }
        try { if (mp != null) { mp.release(); } } catch (Exception e) { /* ignore */ }
        mp = null;
        try { if (am != null) { if (Build.VERSION.SDK_INT >= 26 && focusReq != null) am.abandonAudioFocusRequest(focusReq); } } catch (Exception e) { /* ignore */ }
        try { if (wl != null && wl.isHeld()) wl.release(); } catch (Exception e) { /* ignore */ }
        MwScheduler.prefs(this).edit().putBoolean("sess_active", false).apply();
        inst = null;
        try { stopForeground(true); } catch (Exception e) { /* ignore */ }
        try { ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).cancel(NOTIF_ID); } catch (Exception e) { /* ignore */ }
        stopSelf();
    }

    @Override
    public void onDestroy() {
        if (running) {
            running = false;
            stopVibe();
            try { if (mp != null) mp.release(); } catch (Exception e) { /* ignore */ }
            try { if (wl != null && wl.isHeld()) wl.release(); } catch (Exception e) { /* ignore */ }
        }
        if (inst == this) inst = null;
        super.onDestroy();
    }

    /* -------- audio focus -------- */
    private void requestFocus() {
        try {
            AudioAttributes aa = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build();
            if (Build.VERSION.SDK_INT >= 26) {
                focusReq = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT).setAudioAttributes(aa)
                        .setOnAudioFocusChangeListener(new AudioManager.OnAudioFocusChangeListener() {
                            @Override public void onAudioFocusChange(int change) { /* an alarm keeps playing; the engine owns the gain */ }
                        }).build();
                am.requestAudioFocus(focusReq);
            } else {
                am.requestAudioFocus(null, AudioManager.STREAM_ALARM, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT);
            }
        } catch (Exception e) { /* ignore */ }
    }

    /* -------- vibration -------- */
    private Vibrator getVibrator() {
        try {
            if (Build.VERSION.SDK_INT >= 31) {
                VibratorManager vm = (VibratorManager) getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
                return vm == null ? null : vm.getDefaultVibrator();
            }
            return (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
        } catch (Exception e) { return null; }
    }

    private void startVibe() {
        if (vib == null || !vib.hasVibrator()) return;
        long[] t; int[] a;
        String s = cfg.vibeStrength == null ? "max" : cfg.vibeStrength;
        if ("gentle".equals(s)) { t = new long[]{0, 400, 700}; a = new int[]{0, 120, 0}; }
        else if ("strong".equals(s)) { t = new long[]{0, 900, 200, 900, 200}; a = new int[]{0, 255, 0, 255, 0}; }
        else { t = new long[]{0, 1500, 120, 1500, 120, 2400, 200}; a = new int[]{0, 255, 0, 255, 0, 255, 0}; }   // maximum: near-continuous full-strength
        try {
            VibrationEffect fx;
            if (Build.VERSION.SDK_INT >= 26) {
                if (vib.hasAmplitudeControl()) fx = VibrationEffect.createWaveform(t, a, 0);
                else fx = VibrationEffect.createWaveform(t, 0);
                vib.vibrate(fx, new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build());   // alarm usage: allowed through Do Not Disturb alarm rules
            } else {
                vib.vibrate(t, 0);
            }
            vibrating = true;
        } catch (Exception e) {
            try { if (Build.VERSION.SDK_INT >= 26) vib.vibrate(VibrationEffect.createWaveform(t, 0)); else vib.vibrate(t, 0); vibrating = true; } catch (Exception e2) { /* no vibration available */ }
        }
    }

    private void stopVibe() {
        vibrating = false;
        try { if (vib != null) vib.cancel(); } catch (Exception e) { /* ignore */ }
    }

    /* -------- notification -------- */
    static void ensureChannel(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null || nm.getNotificationChannel(CHANNEL) != null) return;
        NotificationChannel ch = new NotificationChannel(CHANNEL, "Morning alarm", NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription("Shown while the Morning Awakening alarm is active");
        ch.setSound(null, null);
        ch.enableVibration(false);
        ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(ch);
    }

    private Notification buildNotification() {
        ensureChannel(this);
        PendingIntent pi = PendingIntent.getActivity(this, 9103, MwScheduler.launchIntent(this, true), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        NotificationCompat.Builder b = new NotificationCompat.Builder(this, CHANNEL)
                .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
                .setContentTitle("Morning Awakening")
                .setContentText("Tap to open your morning remembrance")
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setOngoing(true)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setFullScreenIntent(pi, true)
                .setContentIntent(pi);
        if (cfg != null && cfg.notifStop) {
            PendingIntent stop = PendingIntent.getService(this, 9104, new Intent(this, MwAlarmService.class).setAction(ACTION_STOP), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            b.addAction(android.R.drawable.ic_menu_close_clear_cancel, "Emergency stop", stop);
        }
        return b.build();
    }

    /** Last resort when the service could not start (OEM background restrictions): a loud full-screen notification, so the alarm is never silently lost. */
    static void postFallbackNotification(Context c) {
        try {
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel("mw_alarm_fallback") == null) {
                NotificationChannel ch = new NotificationChannel("mw_alarm_fallback", "Morning alarm (fallback)", NotificationManager.IMPORTANCE_HIGH);
                ch.setSound(android.media.RingtoneManager.getDefaultUri(android.media.RingtoneManager.TYPE_ALARM),
                        new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build());
                ch.enableVibration(true);
                nm.createNotificationChannel(ch);
            }
            PendingIntent pi = PendingIntent.getActivity(c, 9105, MwScheduler.launchIntent(c, true), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            Notification n = new NotificationCompat.Builder(c, "mw_alarm_fallback").setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
                    .setContentTitle("Morning Awakening").setContentText("Wake up - tap to open")
                    .setCategory(NotificationCompat.CATEGORY_ALARM).setPriority(NotificationCompat.PRIORITY_MAX)
                    .setFullScreenIntent(pi, true).setContentIntent(pi).setAutoCancel(true).build();
            nm.notify(9106, n);
        } catch (Exception e) { /* nothing else to do */ }
    }
}
