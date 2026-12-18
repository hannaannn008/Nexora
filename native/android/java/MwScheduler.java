package com.jeememory.recall;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import java.util.Calendar;
import java.util.TimeZone;

/** Schedules ONLY the Morning Awakening alarm (request codes 9101/9102, its own receiver). Never touches other alarms or notifications. */
final class MwScheduler {
    static final String PREFS = "mw_alarm";
    static final String ACTION_FIRE = "com.jeememory.recall.MW_FIRE";
    private static final int RC_FIRE = 9101, RC_SHOW = 9102;

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

    /** Next trigger in epoch ms for this config, or -1 when disabled. */
    static long nextTrigger(MwCfg cfg, long nowMs) {
        if (!cfg.enabled) return -1;
        TimeZone tz;
        try { tz = TimeZone.getTimeZone(cfg.tz); } catch (Exception e) { tz = TimeZone.getDefault(); }
        Calendar c = Calendar.getInstance(tz);
        c.setTimeInMillis(nowMs);
        c.set(Calendar.HOUR_OF_DAY, cfg.hour);
        c.set(Calendar.MINUTE, cfg.minute);
        c.set(Calendar.SECOND, 0);
        c.set(Calendar.MILLISECOND, 0);
        boolean repeat = false;
        for (boolean b : cfg.days) if (b) repeat = true;
        for (int i = 0; i < 9; i++) {
            boolean dayOk = !repeat || cfg.days[c.get(Calendar.DAY_OF_WEEK) - 1];
            if (c.getTimeInMillis() > nowMs + 1000 && dayOk) return c.getTimeInMillis();
            c.add(Calendar.DAY_OF_YEAR, 1);
        }
        return -1;
    }

    /** (Re)schedule from the stored config. Safe to call any time (launch, boot, time/zone change, after firing). Returns the trigger or -1. */
    static long schedule(Context ctx) {
        SharedPreferences p = prefs(ctx);
        MwCfg cfg = MwCfg.parse(p.getString("cfg", ""));
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        cancel(ctx);
        long t = nextTrigger(cfg, System.currentTimeMillis());
        if (t < 0 || am == null) { p.edit().putLong("next", -1).putString("nextMode", "off").apply(); return -1; }
        PendingIntent fire = firePi(ctx);
        String mode = "exact";
        try {
            boolean canExact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms();
            if (canExact) {
                PendingIntent show = PendingIntent.getActivity(ctx, RC_SHOW, launchIntent(ctx, false), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
                am.setAlarmClock(new AlarmManager.AlarmClockInfo(t, show), fire);
            } else {
                mode = "inexact";            // exact-alarm access is off: Android may delay this alarm. The UI says so honestly.
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, fire);
            }
        } catch (SecurityException se) {
            mode = "inexact";
            try { am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, fire); } catch (Exception e2) { mode = "failed"; }
        } catch (Exception e) { mode = "failed"; }
        p.edit().putLong("next", t).putString("nextMode", mode).apply();
        return t;
    }

    static void cancel(Context ctx) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am != null) { try { am.cancel(firePi(ctx)); } catch (Exception e) { /* ignore */ } }
    }

    private static PendingIntent firePi(Context ctx) {
        Intent i = new Intent(ctx, MwAlarmReceiver.class).setAction(ACTION_FIRE);
        return PendingIntent.getBroadcast(ctx, RC_FIRE, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    static Intent launchIntent(Context ctx, boolean alarm) {
        Intent i = new Intent(ctx, MainActivity.class);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        if (alarm) i.putExtra("mw_alarm", true);
        return i;
    }
}
