package com.jeememory.recall;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

import androidx.core.content.ContextCompat;

/** Fires when AlarmManager triggers the morning alarm: starts the one authoritative alarm service, then books the next occurrence. */
public class MwAlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent intent) {
        if (intent == null || !MwScheduler.ACTION_FIRE.equals(intent.getAction())) return;
        SharedPreferences p = MwScheduler.prefs(ctx);
        MwCfg cfg = MwCfg.parse(p.getString("cfg", ""));
        if (!cfg.enabled) return;
        boolean repeat = false;
        for (boolean b : cfg.days) if (b) repeat = true;
        try {
            Intent s = new Intent(ctx, MwAlarmService.class).setAction(MwAlarmService.ACTION_START);
            s.putExtra("sid", String.valueOf(System.currentTimeMillis()));
            s.putExtra("test", false);
            ContextCompat.startForegroundService(ctx, s);
        } catch (Exception e) {
            MwAlarmService.postFallbackNotification(ctx);   // could not start the service: at least show a full-screen notification
        }
        if (repeat) {
            MwScheduler.schedule(ctx);
        } else {
            // one-shot alarm: switch it off (the app UI syncs this next time it opens)
            try {
                org.json.JSONObject o = new org.json.JSONObject(p.getString("cfg", "{}"));
                o.put("enabled", false);
                p.edit().putString("cfg", o.toString()).putBoolean("oneShotFired", true).putLong("next", -1).putString("nextMode", "off").apply();
            } catch (Exception e) { /* ignore */ }
        }
    }
}
