package com.smartva;

import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.bridge.Arguments;
import android.os.BatteryManager;
import android.content.Context;

public class PerfettoLLMModule extends ReactContextBaseJavaModule {
    
    private static boolean libraryLoaded = false;
    private static boolean bindingsInstalled = false;
    
    static {
        try {
            System.loadLibrary("perfetto_dvfs_native");
            libraryLoaded = true;
            System.out.println("✅ perfetto_dvfs_native library loaded successfully");
        } catch (UnsatisfiedLinkError e) {
            System.err.println("❌ Failed to load perfetto_dvfs_native library: " + e.getMessage());
            libraryLoaded = false;
        }
    }

    // private native void installJSIBindings(long jsiPtr);

    public static native void installJSIBindings(long jsContextNativePointer);

    public PerfettoLLMModule(ReactApplicationContext reactContext) {
        super(reactContext);
    }

    @Override
    public void initialize() {
        super.initialize();

        ReactApplicationContext context = getReactApplicationContext();

        // Only install once JSI runtime is available
        context.runOnJSQueueThread(() -> {
            try {
                PerfettoLLMModule.installJSIBindings(context.getJavaScriptContextHolder().get());
            } catch (Exception e) {
                throw new RuntimeException("PerfettoLLM JSI installation failed!", e);
            }
        });
    }

    @Override
    public String getName() {
        return "PerfettoLLMModule";
    }

    @ReactMethod
    public void installBindingsManually(Promise promise) {
        if (!libraryLoaded) {
            promise.reject("LIBRARY_NOT_LOADED", "Native library not loaded");
            return;
        }
        
        if (bindingsInstalled) {
            promise.resolve(true);
            return;
        }

        try {
            ReactApplicationContext context = getReactApplicationContext();
            if (context == null) {
                promise.reject("NO_CONTEXT", "React context is null");
                return;
            }

            if (!context.hasActiveReactInstance()) {
                promise.reject("NO_REACT_INSTANCE", "No active React instance");
                return;
            }

            long jsContextNativePointer = context.getJavaScriptContextHolder().get();
            if (jsContextNativePointer == 0) {
                promise.reject("INVALID_JS_CONTEXT", "Invalid JavaScript context pointer");
                return;
            }

            installJSIBindings(jsContextNativePointer);
            bindingsInstalled = true;
            System.out.println("✅ PerfettoLLMModule JSI bindings installed manually");
            promise.resolve(true);

        } catch (Exception e) {
            System.err.println("❌ Error installing JSI bindings: " + e.getMessage());
            e.printStackTrace();
            promise.reject("INSTALL_ERROR", e.getMessage());
        }
    }

    @ReactMethod
    public void checkBindingsStatus(Promise promise) {
        try {
            // Return status information
            promise.resolve(bindingsInstalled);
        } catch (Exception e) {
            promise.reject("STATUS_ERROR", e.getMessage());
        }
    }

    @ReactMethod
    public void getBatteryMetrics(Promise promise) {
        try {
            WritableMap batteryData = Arguments.createMap();
            
            // Get battery capacity
            int capacity = getBatteryCapacityImpl();
            batteryData.putInt("capacity", capacity);
            
            // Get battery current
            long current = getBatteryCurrentImpl();
            batteryData.putDouble("current", (double)current);
            
            // Get battery voltage  
            long voltage = getBatteryVoltageImpl();
            batteryData.putDouble("voltage", (double)voltage);
            
            // Get battery charge
            long charge = getBatteryChargeImpl();
            batteryData.putDouble("charge", (double)charge);
            
            // Add metadata
            batteryData.putDouble("timestamp", System.currentTimeMillis());
            batteryData.putString("status", current > 0 ? "Charging" : "Discharging");
            batteryData.putBoolean("valid", capacity >= 0);
            
            promise.resolve(batteryData);
            
        } catch (Exception e) {
            System.err.println("❌ Error getting battery metrics: " + e.getMessage());
            promise.reject("BATTERY_ERROR", e.getMessage());
        }
    }

    // Implementation of BatteryManager methods called from C++ via JNI
    private int getBatteryCapacityImpl() {
        try {
            BatteryManager batteryManager = (BatteryManager) getReactApplicationContext().getSystemService(Context.BATTERY_SERVICE);
            if (batteryManager == null) {
                return -1;
            }
            return batteryManager.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY);
        } catch (Exception e) {
            System.err.println("❌ Error reading battery capacity: " + e.getMessage());
            return -1;
        }
    }

    private long getBatteryCurrentImpl() {
        try {
            BatteryManager batteryManager = (BatteryManager) getReactApplicationContext().getSystemService(Context.BATTERY_SERVICE);
            if (batteryManager == null) {
                return 0;
            }
            // Current in microamperes (negative = discharging, positive = charging)
            return batteryManager.getLongProperty(BatteryManager.BATTERY_PROPERTY_CURRENT_NOW);
        } catch (Exception e) {
            System.err.println("❌ Error reading battery current: " + e.getMessage());
            return 0;
        }
    }

    private long getBatteryVoltageImpl() {
        try {
            // Android BatteryManager doesn't expose voltage directly
            // Use IntentFilter to get voltage from battery broadcast intent
            android.content.IntentFilter ifilter = new android.content.IntentFilter(android.content.Intent.ACTION_BATTERY_CHANGED);
            android.content.Intent batteryStatus = getReactApplicationContext().registerReceiver(null, ifilter);
            
            if (batteryStatus != null) {
                int voltage = batteryStatus.getIntExtra(android.os.BatteryManager.EXTRA_VOLTAGE, -1);
                // Voltage is in millivolts, convert to microvolts
                return voltage * 1000L;
            }
            return 0;
        } catch (Exception e) {
            System.err.println("❌ Error reading battery voltage: " + e.getMessage());
            return 0;
        }
    }

    private long getBatteryChargeImpl() {
        try {
            BatteryManager batteryManager = (BatteryManager) getReactApplicationContext().getSystemService(Context.BATTERY_SERVICE);
            if (batteryManager == null) {
                return 0;
            }
            // Charge counter in microampere-hours
            return batteryManager.getLongProperty(BatteryManager.BATTERY_PROPERTY_CHARGE_COUNTER);
        } catch (Exception e) {
            System.err.println("❌ Error reading battery charge: " + e.getMessage());
            return 0;
        }
    }
}