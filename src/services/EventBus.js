// EventBus - Decoupled communication layer for React Native services
// Eliminates circular dependencies by providing publish/subscribe pattern

import { EventTypes, validateEventData } from '../types/events.js';

class EventBus {
  constructor(maxHistory = 1000) {
    this.listeners = new Map(); // eventType -> Set of listener functions
    this.eventHistory = new Map(); // eventType -> array of recent events
    this.maxHistorySize = maxHistory; // Prevent memory leaks
    this.historyCleanupInterval = 5 * 60 * 1000; // 5 minutes in milliseconds
    this.isDestroyed = false;
    
    // Performance monitoring
    this.stats = {
      eventsPublished: 0,
      eventsDelivered: 0,
      listenersAdded: 0,
      listenersRemoved: 0,
      validationErrors: 0
    };

    // Start periodic cleanup of old events
    this.startHistoryCleanup();
    
    console.log('📡 EventBus initialized');
  }

  /**
   * Start periodic cleanup of old events from history
   */
  startHistoryCleanup() {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
    }
    
    this.cleanupTimer = setInterval(() => {
      this.cleanupOldEvents();
    }, this.historyCleanupInterval);
  }

  /**
   * Remove events older than 5 minutes and enforce size limits
   */
  cleanupOldEvents() {
    if (this.isDestroyed) return;
    
    const fiveMinutesAgo = Date.now() - this.historyCleanupInterval;
    let totalEventsRemoved = 0;
    
    for (const [eventType, events] of this.eventHistory.entries()) {
      const originalLength = events.length;
      
      // Remove old events (older than 5 minutes)
      const recentEvents = events.filter(event => event._publishedAt > fiveMinutesAgo);
      
      // Also enforce max size limit
      if (recentEvents.length > this.maxHistorySize) {
        recentEvents.splice(0, recentEvents.length - this.maxHistorySize);
      }
      
      // Update the history array
      if (recentEvents.length !== originalLength) {
        this.eventHistory.set(eventType, recentEvents);
        totalEventsRemoved += (originalLength - recentEvents.length);
      }
      
      // Remove empty event type entries
      if (recentEvents.length === 0) {
        this.eventHistory.delete(eventType);
      }
    }
    
    if (totalEventsRemoved > 0) {
      console.log(`📡 EventBus: Cleaned up ${totalEventsRemoved} old events`);
    }
  }

  /**
   * Subscribe to an event type
   * @param {string} eventType - Event type from EventTypes
   * @param {function} listener - Callback function to handle events
   * @param {object} options - Optional configuration
   * @returns {function} Unsubscribe function
   */
  subscribe(eventType, listener, options = {}) {
    if (this.isDestroyed) {
      console.warn('⚠️ EventBus: Cannot subscribe after destruction');
      return () => {};
    }

    if (typeof listener !== 'function') {
      throw new Error('EventBus: Listener must be a function');
    }

    // Check if event type is valid by looking for it in EventTypes values
    const validEventTypes = Object.values(EventTypes);
    if (!validEventTypes.includes(eventType)) {
      console.warn(`⚠️ EventBus: Unknown event type: ${eventType}`);
    }

    // Initialize listeners set for this event type
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, new Set());
    }

    const listenersSet = this.listeners.get(eventType);
    
    // Wrap listener with error handling and optional features
    const wrappedListener = async (eventData) => {
      try {
        // Call original listener
        if (options.async) {
          await listener(eventData);
        } else {
          listener(eventData);
        }
      } catch (error) {
        console.error(`❌ EventBus: Error in listener for ${eventType}:`, error);
        
        // Publish error event if requested
        if (options.publishErrors) {
          this.publish(EventTypes.NATIVE_ERROR, {
            source: 'EventBus',
            eventType,
            error: error.message,
            timestamp: Date.now()
          });
        }
      }
    };

    // Store reference for unsubscription
    wrappedListener._original = listener;
    
    listenersSet.add(wrappedListener);
    this.stats.listenersAdded++;

    console.log(`📡 EventBus: Subscribed to ${eventType} (${listenersSet.size} listeners)`);

    // Return unsubscribe function
    return () => {
      if (listenersSet.has(wrappedListener)) {
        listenersSet.delete(wrappedListener);
        this.stats.listenersRemoved++;
        console.log(`📡 EventBus: Unsubscribed from ${eventType} (${listenersSet.size} listeners)`);
        
        // Clean up empty listener sets
        if (listenersSet.size === 0) {
          this.listeners.delete(eventType);
        }
      }
    };
  }

  /**
   * Subscribe to an event and automatically unsubscribe after first event
   * @param {string} eventType - Event type from EventTypes
   * @param {function} listener - Callback function
   * @returns {function} Unsubscribe function
   */
  once(eventType, listener) {
    let unsubscribe = null;
    
    const onceListener = (eventData) => {
      if (unsubscribe) {
        unsubscribe();
      }
      listener(eventData);
    };

    unsubscribe = this.subscribe(eventType, onceListener);
    return unsubscribe;
  }

  /**
   * Publish an event to all subscribers
   * @param {string} eventType - Event type from EventTypes
   * @param {object} eventData - Event payload
   * @param {object} options - Optional configuration
   */
  publish(eventType, eventData = {}, options = {}) {
    if (this.isDestroyed) {
      console.warn('⚠️ EventBus: Cannot publish after destruction');
      return;
    }

    // Validate event data
    if (options.validate !== false) {
      const validation = validateEventData(eventType, eventData);
      if (!validation.valid) {
        console.error(`❌ EventBus: Invalid event data for ${eventType}:`, validation.error);
        this.stats.validationErrors++;
        
        if (options.strictValidation) {
          throw new Error(`EventBus validation failed: ${validation.error}`);
        }
      }
    }

    // Add metadata
    const enrichedEventData = {
      ...eventData,
      _eventType: eventType,
      _timestamp: eventData.timestamp || Date.now(),
      _publishedAt: Date.now()
    };

    // Store in history
    if (!this.eventHistory.has(eventType)) {
      this.eventHistory.set(eventType, []);
    }
    
    const history = this.eventHistory.get(eventType);
    history.push(enrichedEventData);
    
    // Limit history size to prevent memory leaks
    if (history.length > this.maxHistorySize) {
      history.splice(0, history.length - this.maxHistorySize);
    }

    this.stats.eventsPublished++;

    // Deliver to listeners
    const listeners = this.listeners.get(eventType);
    if (listeners && listeners.size > 0) {
      let deliveredCount = 0;
      
      // Use setImmediate to prevent blocking
      setImmediate(() => {
        listeners.forEach((listener) => {
          try {
            listener(enrichedEventData);
            deliveredCount++;
          } catch (error) {
            console.error(`❌ EventBus: Error delivering ${eventType}:`, error);
          }
        });
        
        this.stats.eventsDelivered += deliveredCount;
        
        if (options.debug) {
          console.log(`📡 EventBus: ${eventType} delivered to ${deliveredCount} listeners`);
        }
      });
      
      // console.log(`📡 EventBus: Published ${eventType} to ${listeners.size} listeners`);
    } else {
      console.log(`📡 EventBus: Published ${eventType} (no listeners)`);
    }
  }

  /**
   * Get recent events of a specific type
   * @param {string} eventType - Event type to retrieve
   * @param {number} count - Number of recent events to return
   * @returns {array} Array of recent events
   */
  getRecentEvents(eventType, count = 10) {
    const history = this.eventHistory.get(eventType);
    if (!history) {
      return [];
    }
    
    return history.slice(-count);
  }

  /**
   * Get all listeners for an event type
   * @param {string} eventType - Event type
   * @returns {number} Number of listeners
   */
  getListenerCount(eventType) {
    const listeners = this.listeners.get(eventType);
    return listeners ? listeners.size : 0;
  }

  /**
   * Get EventBus statistics
   * @returns {object} Statistics object
   */
  getStats() {
    return {
      ...this.stats,
      activeEventTypes: this.listeners.size,
      totalListeners: Array.from(this.listeners.values()).reduce((sum, set) => sum + set.size, 0),
      historySize: Array.from(this.eventHistory.values()).reduce((sum, arr) => sum + arr.length, 0)
    };
  }

  /**
   * Clear event history to free memory
   * @param {string} eventType - Optional specific event type to clear
   */
  clearHistory(eventType = null) {
    if (eventType) {
      this.eventHistory.delete(eventType);
      // Silent operation - no logging for individual event type clears
    } else {
      this.eventHistory.clear();
      console.log('📡 EventBus: Cleared all event history');
    }
  }

  /**
   * Remove all listeners for an event type
   * @param {string} eventType - Event type to clear
   */
  removeAllListeners(eventType = null) {
    if (eventType) {
      const listeners = this.listeners.get(eventType);
      if (listeners) {
        this.stats.listenersRemoved += listeners.size;
        this.listeners.delete(eventType);
        console.log(`📡 EventBus: Removed all listeners for ${eventType}`);
      }
    } else {
      const totalListeners = Array.from(this.listeners.values()).reduce((sum, set) => sum + set.size, 0);
      this.listeners.clear();
      this.stats.listenersRemoved += totalListeners;
      console.log('📡 EventBus: Removed all listeners');
    }
  }

  /**
   * Wait for a specific event with timeout
   * @param {string} eventType - Event type to wait for
   * @param {number} timeout - Timeout in milliseconds
   * @returns {Promise} Promise that resolves with event data
   */
  waitForEvent(eventType, timeout = 5000) {
    return new Promise((resolve, reject) => {
      let timeoutId = null;
      let unsubscribe = null;

      // Set up timeout
      timeoutId = setTimeout(() => {
        if (unsubscribe) unsubscribe();
        reject(new Error(`EventBus: Timeout waiting for ${eventType}`));
      }, timeout);

      // Subscribe to event
      unsubscribe = this.once(eventType, (eventData) => {
        if (timeoutId) clearTimeout(timeoutId);
        resolve(eventData);
      });
    });
  }

  /**
   * Reset for experiment cleanup (Phase 1)
   * Clears experiment-related event listeners only
   * Does NOT clear system-level listeners (RAG, Perfetto, etc.)
   */
  resetForExperiment() {
    console.log('🔥 EventBus: Performing reset for experiment cleanup');
    
    // Define experiment-specific event types to clean up
    const experimentEventTypes = [
      EventTypes.INFERENCE_STARTED,
      EventTypes.INFERENCE_COMPLETED,
      EventTypes.INFERENCE_ERROR,
      EventTypes.PREFILL_STARTED,
      EventTypes.PREFILL_COMPLETED,
      EventTypes.DECODE_STARTED,
      EventTypes.DECODE_COMPLETED,
      EventTypes.TOKEN_GENERATED,
      EventTypes.SESSION_STARTED,
      EventTypes.SESSION_STOPPED,
      EventTypes.SESSION_EXPORTED,
      EventTypes.SESSION_ERROR
    ];
    
    let removedListeners = 0;
    let clearedEvents = 0;
    
    // Remove experiment-specific listeners only
    experimentEventTypes.forEach(eventType => {
      const listeners = this.listeners.get(eventType);
      if (listeners) {
        removedListeners += listeners.size;
        this.listeners.delete(eventType);
      }
      
      // Clear experiment event history
      const history = this.eventHistory.get(eventType);
      if (history) {
        clearedEvents += history.length;
        this.eventHistory.delete(eventType);
      }
    });
    
    // Reset experiment-related stats but keep system stats
    this.stats.eventsPublished = 0;
    this.stats.eventsDelivered = 0;
    this.stats.validationErrors = 0;
    // Keep listenersAdded and listenersRemoved for debugging
    
    console.log(`✅ EventBus: Experiment reset completed - removed ${removedListeners} listeners, cleared ${clearedEvents} events`);
  }

  /**
   * Destroy the EventBus and clean up resources
   */
  destroy() {
    console.log('📡 EventBus: Destroying...');
    
    // Clear cleanup timer
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }
    
    this.removeAllListeners();
    this.clearHistory();
    this.isDestroyed = true;
    
    console.log('📡 EventBus: Destroyed with stats:', this.getStats());
  }

  /**
   * Debug utility to log current state
   */
  debug() {
    console.log('📡 EventBus Debug:', {
      stats: this.getStats(),
      eventTypes: Array.from(this.listeners.keys()),
      recentEvents: Array.from(this.eventHistory.keys()).map(type => ({
        type,
        count: this.eventHistory.get(type).length
      }))
    });
  }
}

// Export singleton instance
const eventBus = new EventBus();
export default eventBus;