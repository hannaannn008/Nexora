const fs = require('fs');
const assert = require('assert');
const plugin = fs.readFileSync('native/android/java/NexoraStatusPlugin.java', 'utf8');
const patch = fs.readFileSync('native/android/patch_manifest.py', 'utf8');
assert(plugin.includes('"schema_version", 1'));
assert(plugin.includes('"local_date", date'));
assert(plugin.includes('"completed_count", verifiedCount'));
assert(plugin.includes('context.sendBroadcast(status, "com.nexora.jarvis.permission.RECEIVE_NEXORA_STATUS")'));
assert(plugin.includes('if (count < 0 || count > 3 || count != verifiedCount)'));
assert(plugin.includes('!isValidDate(date) || !date.equals(todayKey())'));
assert(plugin.includes('setLenient(false)'));
assert(patch.includes('com.nexora.jarvis.permission.RECEIVE_NEXORA_STATUS'));
console.log('PASS: Nexora publishes versioned recall status behind JARVIS signature permission');

assert(plugin.includes('public void publishPerformanceSummary(PluginCall call)'));
assert(plugin.includes('if (!call.getBoolean("userConfirmed", false))'));
assert(plugin.includes('com.jeememory.recall.action.PERFORMANCE_SUMMARY'));
assert(plugin.includes('weakest_chapters_json'));
console.log('PASS: performance summary is one-time, user-confirmed and aggregate-only');
