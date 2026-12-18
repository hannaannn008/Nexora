package com.jeememory.recall;

import android.app.AlarmManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

import androidx.core.content.ContextCompat;

/** Restores the schedule after reboot / app update / time or time-zone change / exact-alarm permission change, and resumes an interrupted session. */
public class MwBootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent intent) {
        if (intent == null || intent.getAction() == null) return;
        String a = intent.getAction();
        boolean ok = Intent.ACTION_BOOT_COMPLETED.equals(a) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(a)
                || Intent.ACTION_TIME_CHANGED.equals(a) || Intent.ACTION_TIMEZONE_CHANGED.equals(a)
                || "android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED".equals(a)
                || "android.intent.action.LOCKED_BOOT_COMPLETED".equals(a);
        if (!ok) return;
        try { MwScheduler.schedule(ctx); } catch (Exception e) { /* ignore */ }
        if (Intent.ACTION_BOOT_COMPLETED.equals(a)) {
            SharedPreferences p = MwScheduler.prefs(ctx);
            long start = p.getLong("sess_start", 0);
            // a real morning session was running when the device went down (battery died / restart): bring it back, same session id
            if (p.getBoolean("sess_active", false) && !p.getBoolean("sess_test", false) && System.currentTimeMillis() - start < 90L * 60000L) {
                try {
                    Intent s = new Intent(ctx, MwAlarmService.class).setAction(MwAlarmService.ACTION_START);
                    s.putExtra("sid", p.getString("sess_sid", String.valueOf(System.currentTimeMillis())));
                    s.putExtra("test", false);
                    s.putExtra("resume", true);
                    ContextCompat.startForegroundService(ctx, s);
                } catch (Exception e) { /* background start refused: nothing more can be done safely */ }
            }
        }
    }
}
