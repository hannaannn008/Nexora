package com.jeememory.recall;

import android.Manifest;
import android.app.Activity;
import android.app.AlarmManager;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.provider.Settings;
import android.util.Base64;
import android.view.WindowManager;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

/** JS bridge for the Morning Awakening native alarm. All alarm logic lives in MwAlarmService / MwEngine / MwScheduler, not here. */
@CapacitorPlugin(name = "MorningAlarm")
public class MwPlugin extends Plugin {
    private MediaPlayer preview;

    /** Lock-screen visibility + keep-awake only while an alarm session is on screen. */
    static void setAlarmWindow(final Activity a, final boolean on) {
        if (a == null) return;
        a.runOnUiThread(new Runnable() {
            @Override public void run() {
                try {
                    if (Build.VERSION.SDK_INT >= 27) { a.setShowWhenLocked(on); a.setTurnScreenOn(on); }
                    else {
                        int f = WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON;
                        if (on) a.getWindow().addFlags(f); else a.getWindow().clearFlags(f);
                    }
                    if (on) a.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    else a.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                } catch (Exception e) { /* ignore */ }
            }
        });
    }

    private JSObject toJs(JSONObject o) throws Exception { return new JSObject(o.toString()); }

    private JSONObject statusObj() throws Exception {
        Context c = getContext();
        JSONObject o = new JSONObject();
        SharedPreferences p = MwScheduler.prefs(c);
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        PowerManager pm = (PowerManager) c.getSystemService(Context.POWER_SERVICE);
        AudioManager au = (AudioManager) c.getSystemService(Context.AUDIO_SERVICE);
        boolean exact = Build.VERSION.SDK_INT < 31 || (am != null && am.canScheduleExactAlarms());
        boolean notif = Build.VERSION.SDK_INT < 33 || ContextCompat.checkSelfPermission(c, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
        if (notif && nm != null && !nm.areNotificationsEnabled()) notif = false;
        boolean fsi = Build.VERSION.SDK_INT < 34 || (nm != null && nm.canUseFullScreenIntent());
        boolean battery = Build.VERSION.SDK_INT < 23 || (pm != null && pm.isIgnoringBatteryOptimizations(c.getPackageName()));
        boolean hasVib = false;
        try {
            Vibrator v = Build.VERSION.SDK_INT >= 31 ? ((VibratorManager) c.getSystemService(Context.VIBRATOR_MANAGER_SERVICE)).getDefaultVibrator() : (Vibrator) c.getSystemService(Context.VIBRATOR_SERVICE);
            hasVib = v != null && v.hasVibrator();
        } catch (Exception e) { /* none */ }
        o.put("sdk", Build.VERSION.SDK_INT).put("exactOk", exact).put("notifOk", notif).put("fsiOk", fsi).put("batteryIgnored", battery)
                .put("hasVibrator", hasVib).put("next", p.getLong("next", -1)).put("nextMode", p.getString("nextMode", "off"))
                .put("alarmVol", au == null ? 0 : au.getStreamVolume(AudioManager.STREAM_ALARM))
                .put("alarmVolMax", au == null ? 0 : au.getStreamMaxVolume(AudioManager.STREAM_ALARM))
                .put("oneShotFired", p.getBoolean("oneShotFired", false))
                .put("active", MwAlarmService.isActive()).put("manufacturer", Build.MANUFACTURER).put("model", Build.MODEL);
        return o;
    }

    @PluginMethod
    public void status(PluginCall call) {
        try { call.resolve(toJs(statusObj())); } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
    }

    /** Stores the full configuration JSON and (re)schedules the alarm. */
    @PluginMethod
    public void configure(PluginCall call) {
        try {
            String cfg = call.getString("config", "{}");
            SharedPreferences p = MwScheduler.prefs(getContext());
            p.edit().putString("cfg", cfg).putBoolean("oneShotFired", false).apply();
            MwScheduler.schedule(getContext());
            call.resolve(toJs(statusObj()));
        } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
    }

    @PluginMethod
    public void startTest(PluginCall call) {
        try {
            if (MwAlarmService.isActive()) { call.reject("An alarm session is already running"); return; }
            Intent s = new Intent(getContext(), MwAlarmService.class).setAction(MwAlarmService.ACTION_START);
            s.putExtra("sid", "test" + System.currentTimeMillis());
            s.putExtra("test", true);
            s.putExtra("scale", (float) call.getDouble("scale", 1.0).doubleValue());
            ContextCompat.startForegroundService(getContext(), s);
            call.resolve();
        } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
    }

    @PluginMethod
    public void getState(PluginCall call) {
        try {
            JSONObject o = MwAlarmService.snapshot(getContext());
            SharedPreferences p = MwScheduler.prefs(getContext());
            if (o.optBoolean("active")) setAlarmWindow(getActivity(), true);
            o.put("oneShotFired", p.getBoolean("oneShotFired", false));
            call.resolve(toJs(o));
        } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
    }

    @PluginMethod
    public void signal(PluginCall call) {
        MwAlarmService.signal(call.getString("type", ""));
        call.resolve();
    }

    /** START MY DAY / emergency stop. */
    @PluginMethod
    public void dismiss(PluginCall call) {
        MwAlarmService.requestStop();
        setAlarmWindow(getActivity(), false);
        call.resolve();
    }

    @PluginMethod
    public void windowFlags(PluginCall call) {
        setAlarmWindow(getActivity(), call.getBoolean("on", false));
        call.resolve();
    }

    @PluginMethod
    public void requestNotifPermission(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= 33 && ContextCompat.checkSelfPermission(getContext(), Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
                ActivityCompat.requestPermissions(getActivity(), new String[]{Manifest.permission.POST_NOTIFICATIONS}, 7001);
            call.resolve();
        } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
    }

    /** which: exact | fsi | battery | notif | app */
    @PluginMethod
    public void openSettings(PluginCall call) {
        String w = call.getString("which", "app");
        Context c = getContext();
        String pkg = c.getPackageName();
        Intent i = null;
        try {
            if ("exact".equals(w) && Build.VERSION.SDK_INT >= 31) i = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + pkg));
            else if ("fsi".equals(w) && Build.VERSION.SDK_INT >= 34) i = new Intent("android.settings.MANAGE_APP_USE_FULL_SCREEN_INTENT", Uri.parse("package:" + pkg));
            else if ("battery".equals(w) && Build.VERSION.SDK_INT >= 23) i = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + pkg));
            else if ("notif".equals(w) && Build.VERSION.SDK_INT >= 26) i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, pkg);
            if (i == null) i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            c.startActivity(i);
            call.resolve();
        } catch (Exception e) {
            try {
                Intent f = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                c.startActivity(f);
                call.resolve();
            } catch (Exception e2) { call.reject(String.valueOf(e2.getMessage())); }
        }
    }

    /* ---------------- ringtone library ---------------- */
    @PluginMethod
    public void listRingtones(PluginCall call) {
        try { JSObject r = new JSObject(); r.put("items", MwRingtones.list(getContext())); call.resolve(r); }
        catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
    }

    @PluginMethod
    public void ringtoneChunk(PluginCall call) {
        try {
            String id = call.getString("id", "x");
            byte[] data = Base64.decode(call.getString("data", ""), Base64.DEFAULT);
            MwRingtones.appendChunk(getContext(), id, data, call.getBoolean("first", false));
            call.resolve();
        } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
    }

    @PluginMethod
    public void ringtoneEnd(PluginCall call) {
        try {
            String full = MwRingtones.finish(getContext(), call.getString("id", "x"), call.getString("name", ""));
            JSObject r = new JSObject(); r.put("id", full); call.resolve(r);
        } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
    }

    @PluginMethod
    public void deleteRingtone(PluginCall call) {
        stopPreviewInternal();
        boolean ok = MwRingtones.delete(getContext(), call.getString("id", ""));
        JSObject r = new JSObject(); r.put("deleted", ok); call.resolve(r);
    }

    @PluginMethod
    public void previewRingtone(PluginCall call) {
        try {
            if (MwAlarmService.isActive()) { call.reject("An alarm is running"); return; }
            stopPreviewInternal();
            float v = (float) Math.max(0.02, Math.min(1.0, call.getDouble("volume", 0.4)));
            preview = MwRingtones.open(getContext(), call.getString("id", MwRingtones.BUILTIN), v, false);
            preview.start();
            call.resolve();
        } catch (Exception e) { call.reject("Could not play this ringtone"); }
    }

    @PluginMethod
    public void stopPreview(PluginCall call) { stopPreviewInternal(); call.resolve(); }

    private void stopPreviewInternal() {
        try { if (preview != null) { preview.stop(); preview.release(); } } catch (Exception e) { /* ignore */ }
        preview = null;
    }

    @Override
    protected void handleOnDestroy() { stopPreviewInternal(); super.handleOnDestroy(); }
}
