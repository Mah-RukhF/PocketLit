package com.smartva;

import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.bridge.Arguments;

import android.util.Log;

/**
 * PERFETTO ONLY Academic Module - NO SNAPSHOT COLLECTION
 * Replaces all snapshot-based performance monitoring with Perfetto-only DVFS tracking
 */
public class PerfettoAcademicModule extends ReactContextBaseJavaModule {
    private static final String MODULE_NAME = "PerfettoAcademicModule";
    private static final String TAG = "PerfettoAcademic";
    
    // Native library loading
    static {
        try {
            System.loadLibrary("smartva");
            Log.i(TAG, "Native library loaded successfully");
        } catch (UnsatisfiedLinkError e) {
            Log.e(TAG, "Failed to load native library", e);
        }
    }
    
    // Native method declarations - PERFETTO ONLY
    private native boolean nativeStartAcademicDVFSSession(String sessionId);
    private native String nativeExportAcademicDVFSData();
    private native boolean nativeMarkInferencePhaseForDVFS(String phase, String modelName, int tokenCount, double timestamp);
    private native String nativeGetCurrentPerfettoSnapshot();
    
    public PerfettoAcademicModule(ReactApplicationContext reactContext) {
        super(reactContext);
    }

    @Override
    public String getName() {
        return MODULE_NAME;
    }

    /**
     * Start PERFETTO ONLY academic DVFS session - NO FALLBACKS
     */
    @ReactMethod
    public void startAcademicDVFSSession(String sessionId, Promise promise) {
        Log.i(TAG, "Starting PERFETTO DVFS academic session: " + sessionId);
        
        try {
            boolean success = nativeStartAcademicDVFSSession(sessionId);
            
            if (success) {
                Log.i(TAG, "PERFETTO DVFS session started successfully - NO FALLBACKS");
                WritableMap result = Arguments.createMap();
                result.putString("sessionId", sessionId);
                result.putBoolean("perfettoOnly", true);
                result.putBoolean("snapshotFallback", false);
                result.putDouble("timestamp", System.currentTimeMillis());
                promise.resolve(result);
            } else {
                String error = "Failed to start PERFETTO DVFS session - no fallbacks available";
                Log.e(TAG, error);
                promise.reject("PERFETTO_DVFS_START_FAILED", error);
            }
            
        } catch (Exception e) {
            Log.e(TAG, "PERFETTO DVFS session start exception - NO FALLBACKS", e);
            promise.reject("PERFETTO_DVFS_EXCEPTION", e.getMessage());
        }
    }

    /**
     * Export PERFETTO ONLY academic DVFS data - NO SNAPSHOT DATA
     */
    @ReactMethod 
    public void exportAcademicDVFSData(Promise promise) {
        Log.i(TAG, "Exporting PERFETTO DVFS academic data - NO SNAPSHOTS");
        
        try {
            String exportJson = nativeExportAcademicDVFSData();
            
            if (exportJson != null && !exportJson.isEmpty()) {
                Log.i(TAG, "PERFETTO DVFS data exported successfully - " + exportJson.length() + " bytes");
                promise.resolve(exportJson);
            } else {
                String error = "Failed to export PERFETTO DVFS data - no fallbacks available";
                Log.e(TAG, error);
                promise.reject("PERFETTO_DVFS_EXPORT_FAILED", error);
            }
            
        } catch (Exception e) {
            Log.e(TAG, "PERFETTO DVFS export exception", e);
            promise.reject("PERFETTO_DVFS_EXPORT_EXCEPTION", e.getMessage());
        }
    }

    /**
     * Mark inference phase in PERFETTO trace for DVFS correlation - NO SNAPSHOTS
     */
    @ReactMethod
    public void markInferencePhaseForDVFS(String phase, String modelName, int tokenCount, double timestamp, Promise promise) {
        Log.d(TAG, "Marking PERFETTO DVFS phase: " + phase + " for model: " + modelName);
        
        try {
            boolean success = nativeMarkInferencePhaseForDVFS(phase, modelName, tokenCount, timestamp);
            
            if (success) {
                WritableMap result = Arguments.createMap();
                result.putString("phase", phase);
                result.putString("modelName", modelName);
                result.putInt("tokenCount", tokenCount);
                result.putDouble("timestamp", timestamp);
                result.putBoolean("perfettoMarked", true);
                promise.resolve(result);
            } else {
                Log.w(TAG, "Failed to mark PERFETTO DVFS phase - continuing without phase marking");
                // Don't fail the promise - phase marking is optional for DVFS correlation
                WritableMap result = Arguments.createMap();
                result.putBoolean("perfettoMarked", false);
                promise.resolve(result);
            }
            
        } catch (Exception e) {
            Log.e(TAG, "PERFETTO phase marking exception", e);
            // Don't fail - phase marking is for correlation enhancement only
            WritableMap result = Arguments.createMap();
            result.putBoolean("perfettoMarked", false);
            result.putString("error", e.getMessage());
            promise.resolve(result);
        }
    }

    /**
     * Get current PERFETTO system snapshot - CONTINUOUS TRACING DATA
     */
    @ReactMethod
    public void getCurrentPerfettoSnapshot(Promise promise) {
        try {
            String snapshotJson = nativeGetCurrentPerfettoSnapshot();
            
            if (snapshotJson != null && !snapshotJson.isEmpty()) {
                Log.d(TAG, "PERFETTO real-time snapshot retrieved");
                promise.resolve(snapshotJson);
            } else {
                Log.w(TAG, "PERFETTO real-time snapshot unavailable");
                WritableMap emptySnapshot = Arguments.createMap();
                emptySnapshot.putDouble("timestamp", System.currentTimeMillis());
                emptySnapshot.putBoolean("perfettoData", false);
                promise.resolve(emptySnapshot);
            }
            
        } catch (Exception e) {
            Log.e(TAG, "PERFETTO snapshot exception", e);
            WritableMap errorSnapshot = Arguments.createMap();
            errorSnapshot.putDouble("timestamp", System.currentTimeMillis());
            errorSnapshot.putBoolean("perfettoData", false);
            errorSnapshot.putString("error", e.getMessage());
            promise.resolve(errorSnapshot);
        }
    }

    /**
     * Test PERFETTO availability - NO FALLBACK TESTING
     */
    @ReactMethod
    public void testPerfettoAvailability(Promise promise) {
        Log.i(TAG, "Testing PERFETTO availability - NO FALLBACKS");
        
        try {
            // Test by starting and immediately stopping a test session
            boolean testStart = nativeStartAcademicDVFSSession("perfetto_test_session");
            
            if (testStart) {
                String testExport = nativeExportAcademicDVFSData();
                boolean testSuccess = (testExport != null);
                
                WritableMap result = Arguments.createMap();
                result.putBoolean("available", testSuccess);
                result.putBoolean("perfettoOnly", true);
                result.putBoolean("snapshotFallback", false);
                result.putString("status", testSuccess ? "PERFETTO_AVAILABLE" : "PERFETTO_EXPORT_FAILED");
                
                Log.i(TAG, "PERFETTO availability test result: " + testSuccess);
                promise.resolve(result);
            } else {
                WritableMap result = Arguments.createMap();
                result.putBoolean("available", false);
                result.putBoolean("perfettoOnly", true);
                result.putBoolean("snapshotFallback", false);
                result.putString("status", "PERFETTO_START_FAILED");
                
                Log.e(TAG, "PERFETTO not available - NO FALLBACKS");
                promise.resolve(result);
            }
            
        } catch (Exception e) {
            Log.e(TAG, "PERFETTO availability test exception", e);
            WritableMap result = Arguments.createMap();
            result.putBoolean("available", false);
            result.putBoolean("perfettoOnly", true);
            result.putBoolean("snapshotFallback", false);
            result.putString("status", "PERFETTO_EXCEPTION");
            result.putString("error", e.getMessage());
            promise.resolve(result);
        }
    }
}