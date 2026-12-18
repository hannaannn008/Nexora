package com.jeememory.recall;

/**
 * Adaptive wake-up state machine + volume target calculator. Pure Java (no Android classes).
 * It never touches audio itself: the service asks tick(now) for the gain the single audio controller should move to.
 * It does NOT detect sleep. It only classifies interaction patterns (taps / holds / progress) on this device.
 *
 * States: A initial gentle wake-up, B possibly awake, C active wake-up confirmed, D possible return to sleep, E repeated non-response.
 */
final class MwEngine {
    static final int A = 0, B = 1, C = 2, D = 3, E = 4;
    static final String[] NAMES = {"A · Gentle wake-up", "B · Possibly awake", "C · Awake confirmed", "D · Possible return to sleep", "E · Repeated non-response"};

    final MwCfg cfg;
    private final long startT;
    private long lastMeaningfulT;
    private long lastTickT;
    private long lastFailT = -1000000;
    private int failStreak = 0;
    private boolean everMeaningful = false;
    private boolean inDua = false;
    private boolean classicBoost = false;      // classic mode: ramp back to max after entry timeout / leaving Dua
    private long classicBoostT = 0;
    volatile float gain;
    volatile float conf = 0f;
    volatile int state = A;
    volatile long idleMs = 0;

    MwEngine(MwCfg cfg, long now) {
        this.cfg = cfg;
        this.startT = now;
        this.lastMeaningfulT = now;
        this.lastTickT = now;
        this.gain = cfg.adaptive ? cfg.startVol : cfg.gentleTarget;
    }

    /** Evidence from the UI. Types: tap, tripleTap, enterDua, holdStart, holdAbandon, holdComplete, duaAdvance, leaveDua, entryTimeout. */
    synchronized void signal(String type, long now) {
        if (type == null) return;
        switch (type) {
            case "tap": addConf(4f); break;                                               // weak evidence, does not reset the idle clock
            case "tripleTap": meaningful(now); addConf(20f); break;                       // moderate
            case "enterDua": meaningful(now); inDua = true; classicBoost = false; addConf(25f); break;   // stronger
            case "holdStart": meaningful(now); addConf(8f); break;                        // moderate, below the confirm line on its own
            case "holdAbandon":
                if (now - lastFailT > 30000) failStreak = 0;
                failStreak++; lastFailT = now; addConf(-8f); break;                       // not meaningful: idle clock keeps running
            case "holdComplete": meaningful(now); failStreak = 0; addConf(30f); break;    // strong
            case "duaAdvance": meaningful(now); addConf(15f); break;                      // consecutive progress: very strong over time
            case "leaveDua": meaningful(now); inDua = false; conf *= 0.5f; if (!cfg.adaptive) { classicBoost = true; classicBoostT = now; } break;
            case "entryTimeout":
                inDua = false; conf = 0f; everMeaningful = false; lastMeaningfulT = now; failStreak = 0;
                if (!cfg.adaptive) { classicBoost = true; classicBoostT = now; }
                break;
            default: break;
        }
    }

    private void meaningful(long now) { everMeaningful = true; lastMeaningfulT = now; }
    private void addConf(float d) { conf = Math.max(0f, Math.min(100f, conf + d)); }

    private long grace() { return failStreak >= 3 ? Math.max(3000, cfg.graceMs / 2) : cfg.graceMs; }

    /** Advance the model to 'now' (scaled clock, ms) and return the gain (0..maxVol) the audio controller should reach. */
    synchronized float tick(long now) {
        long dt = Math.max(0, Math.min(500, now - lastTickT));
        lastTickT = now;
        if (!cfg.adaptive) return classicTick(now, dt);

        long idle = now - lastMeaningfulT;
        idleMs = idle;
        long g = grace();
        // confidence decays while the screen is left alone
        if (idle > 5000) conf = Math.max(0f, conf - 2f * dt / 1000f);

        boolean engaged = everMeaningful && conf >= cfg.confThreshold && idle <= g;
        float floor;
        int st;
        if (engaged) { st = C; floor = cfg.silentEngaged ? 0f : cfg.awakeLevel; }
        else if (everMeaningful) { st = (idle <= g) ? B : D; floor = cfg.awakeLevel; }
        else { st = A; floor = cfg.gentleTarget; }

        float target = floor;
        if (idle > g) {
            long d = idle - g;
            float l1 = Math.max(floor, cfg.lvl1), l2 = Math.max(floor, cfg.lvl2);
            if (d <= cfg.step1Ms) target = lerp(floor, l1, d / (float) cfg.step1Ms);
            else if (d <= cfg.step1Ms + cfg.step2Ms) target = lerp(l1, l2, (d - cfg.step1Ms) / (float) cfg.step2Ms);
            else {
                target = lerp(l2, cfg.maxVol, Math.min(1f, (d - cfg.step1Ms - cfg.step2Ms) / (float) cfg.climbMs));
                st = E;
            }
            if (!everMeaningful && d <= cfg.step1Ms + cfg.step2Ms) st = A;
        }
        // entering D: a lapse costs confidence so one more hold is needed to be trusted again
        if (st == D || st == E) conf = Math.min(conf, cfg.confThreshold * 0.5f);
        state = st;
        target = Math.max(0f, Math.min(cfg.maxVol, target));

        // slew-limited move: no jumps, an interaction immediately re-targets (cancels a running upward ramp)
        float upRate;
        if (!everMeaningful && now - startT < cfg.gentleRampMs + 400) upRate = Math.max(0.0001f, (cfg.gentleTarget - cfg.startVol)) / cfg.gentleRampMs;
        else upRate = cfg.maxVol / (float) cfg.upMs;
        float downRate = cfg.maxVol / (float) cfg.downMs;
        float step;
        if (target > gain) { step = Math.min(target - gain, upRate * dt); gain += step; }
        else if (target < gain) { step = Math.min(gain - target, downRate * dt); gain -= step; }
        return gain;
    }

    /** Classic (non-adaptive) behaviour from the first spec: 35% -> 100% over 5 s, 30% inside the Dua section, back to max over 5 s after a timeout. */
    private float classicTick(long now, long dt) {
        float target;
        long since = now - startT;
        if (inDua) { target = cfg.duaClassic * cfg.maxVol; state = B; }
        else if (classicBoost) { target = cfg.maxVol; state = A; }
        else { target = cfg.maxVol; state = A; }
        idleMs = now - lastMeaningfulT;
        float rate = cfg.maxVol / 5000f;
        if (inDua) rate = cfg.maxVol / 1500f;
        if (!inDua && since < 5000 && !classicBoost) { /* initial ramp starts at 35% of max */
            if (gain < cfg.gentleTarget * cfg.maxVol) gain = cfg.gentleTarget * cfg.maxVol;
        }
        if (target > gain) gain = Math.min(target, gain + rate * dt);
        else gain = Math.max(target, gain - rate * dt);
        return gain;
    }

    private static float lerp(float a, float b, float t) { return a + (b - a) * Math.max(0f, Math.min(1f, t)); }

    boolean wantsVibration() {
        if (!cfg.vibeOn) return false;
        if (cfg.vibeStopWhenEngaged && state == C) return false;
        return true;
    }
}
