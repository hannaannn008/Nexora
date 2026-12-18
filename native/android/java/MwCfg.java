package com.jeememory.recall;

import org.json.JSONArray;
import org.json.JSONObject;

/** Immutable-ish snapshot of the Morning Awakening configuration pushed from the web UI (JSON). All numbers already resolved per audio profile. */
final class MwCfg {
    boolean enabled = false;
    int hour = 5, minute = 0;
    boolean[] days = new boolean[7];          // index 0 = Sunday ... 6 = Saturday; all false = one-shot
    String tz = "Asia/Kolkata";
    String ringtone = "builtin:loud";

    boolean adaptive = true;
    float startVol = 0.12f, gentleTarget = 0.35f, awakeLevel = 0.12f, maxVol = 1f, lvl1 = 0.20f, lvl2 = 0.35f, duaClassic = 0.30f;
    long gentleRampMs = 5000, upMs = 12000, downMs = 4000, graceMs = 15000, step1Ms = 10000, step2Ms = 10000, climbMs = 60000;
    float confThreshold = 60f;
    boolean silentEngaged = true;

    boolean vibeOn = true;
    String vibeStrength = "max";              // gentle | strong | max
    boolean vibeStopWhenEngaged = true;

    int failsafeMin = 120;
    boolean liftMuted = true;
    boolean notifStop = false;

    static MwCfg parse(String json) {
        MwCfg c = new MwCfg();
        if (json == null || json.length() < 2) return c;
        try {
            JSONObject o = new JSONObject(json);
            c.enabled = o.optBoolean("enabled", false);
            c.hour = clampI(o.optInt("hour", 5), 0, 23);
            c.minute = clampI(o.optInt("minute", 0), 0, 59);
            JSONArray d = o.optJSONArray("days");
            if (d != null) for (int i = 0; i < 7 && i < d.length(); i++) c.days[i] = d.optInt(i, 0) != 0;
            c.tz = o.optString("tz", "Asia/Kolkata");
            c.ringtone = o.optString("ringtone", "builtin:loud");
            c.adaptive = o.optBoolean("adaptive", true);
            c.startVol = f(o, "startVol", c.startVol);
            c.gentleTarget = f(o, "gentleTarget", c.gentleTarget);
            c.awakeLevel = f(o, "awakeLevel", c.awakeLevel);
            c.maxVol = Math.max(0.05f, f(o, "maxVol", c.maxVol));
            c.lvl1 = f(o, "lvl1", c.lvl1);
            c.lvl2 = f(o, "lvl2", c.lvl2);
            c.duaClassic = f(o, "duaClassic", c.duaClassic);
            c.gentleRampMs = Math.max(500, o.optLong("gentleRampMs", c.gentleRampMs));
            c.upMs = Math.max(500, o.optLong("upMs", c.upMs));
            c.downMs = Math.max(300, o.optLong("downMs", c.downMs));
            c.graceMs = Math.max(2000, o.optLong("graceMs", c.graceMs));
            c.step1Ms = Math.max(1000, o.optLong("step1Ms", c.step1Ms));
            c.step2Ms = Math.max(1000, o.optLong("step2Ms", c.step2Ms));
            c.climbMs = Math.max(2000, o.optLong("climbMs", c.climbMs));
            c.confThreshold = f(o, "confThreshold", c.confThreshold);
            c.silentEngaged = o.optBoolean("silentEngaged", true);
            c.vibeOn = o.optBoolean("vibeOn", true);
            c.vibeStrength = o.optString("vibeStrength", "max");
            c.vibeStopWhenEngaged = o.optBoolean("vibeStopWhenEngaged", true);
            c.failsafeMin = clampI(o.optInt("failsafeMin", 120), 5, 600);
            c.liftMuted = o.optBoolean("liftMuted", true);
            c.notifStop = o.optBoolean("notifStop", false);
        } catch (Exception e) { /* keep defaults */ }
        // keep every level inside [0, maxVol]
        c.startVol = Math.min(c.startVol, c.maxVol);
        c.gentleTarget = Math.min(c.gentleTarget, c.maxVol);
        c.awakeLevel = Math.min(c.awakeLevel, c.maxVol);
        c.lvl1 = Math.min(c.lvl1, c.maxVol);
        c.lvl2 = Math.min(c.lvl2, c.maxVol);
        return c;
    }

    private static float f(JSONObject o, String k, float d) { return (float) o.optDouble(k, d); }
    private static int clampI(int v, int lo, int hi) { return Math.max(lo, Math.min(hi, v)); }
}
