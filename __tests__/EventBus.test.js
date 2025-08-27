// EventBus Memory Leak Prevention Tests

import EventBus from '../src/services/EventBus.js';
import { EventTypes } from '../src/types/events.js';

describe('EventBus Memory Leak Prevention', () => {
  let eventBus;

  beforeEach(() => {
    // Create new EventBus instance for each test
    eventBus = new EventBus(100); // Lower maxHistory for testing
  });

  afterEach(() => {
    if (eventBus) {
      eventBus.destroy();
    }
  });

  test('should limit history size to maxHistory parameter', () => {
    const testEventType = EventTypes.PERFORMANCE_METRIC || 'TEST_EVENT';
    
    // Publish more events than maxHistory
    for (let i = 0; i < 150; i++) {
      eventBus.publish(testEventType, { value: i });
    }
    
    const stats = eventBus.getStats();
    expect(stats.historySize).toBeLessThanOrEqual(100);
    
    // Verify we kept the most recent events
    const recentEvents = eventBus.getRecentEvents(testEventType, 10);
    expect(recentEvents).toHaveLength(10);
    expect(recentEvents[recentEvents.length - 1].value).toBe(149); // Last event
  });

  test('should clean up old events after time interval', (done) => {
    const testEventType = EventTypes.PERFORMANCE_METRIC || 'TEST_EVENT';
    
    // Create EventBus with very short cleanup interval for testing
    const testBus = new EventBus(1000);
    testBus.historyCleanupInterval = 100; // 100ms instead of 5 minutes
    testBus.startHistoryCleanup();
    
    // Publish some events
    testBus.publish(testEventType, { value: 1 });
    testBus.publish(testEventType, { value: 2 });
    
    // Verify events are there initially
    expect(testBus.getRecentEvents(testEventType)).toHaveLength(2);
    
    // Wait for cleanup to happen (events will be older than cleanup interval)
    setTimeout(() => {
      // Manually trigger cleanup for immediate verification
      testBus.cleanupOldEvents();
      
      // Should be cleaned up now
      expect(testBus.getRecentEvents(testEventType)).toHaveLength(0);
      
      testBus.destroy();
      done();
    }, 150); // Wait longer than cleanup interval
  });

  test('should not grow history unbounded with mixed event types', () => {
    const eventTypes = [
      EventTypes.PERFORMANCE_METRIC || 'EVENT_A',
      EventTypes.NATIVE_ERROR || 'EVENT_B',
      'EVENT_C'
    ];
    
    // Publish many events of different types
    for (let i = 0; i < 300; i++) {
      const eventType = eventTypes[i % eventTypes.length];
      eventBus.publish(eventType, { iteration: i });
    }
    
    const stats = eventBus.getStats();
    
    // Total history should not exceed maxHistory * number of event types
    expect(stats.historySize).toBeLessThanOrEqual(100 * eventTypes.length);
    
    // Each event type should be limited
    eventTypes.forEach(eventType => {
      const events = eventBus.getRecentEvents(eventType, 1000);
      expect(events.length).toBeLessThanOrEqual(100);
    });
  });

  test('should properly clean up timer on destroy', () => {
    const spy = jest.spyOn(global, 'clearInterval');
    
    eventBus.destroy();
    
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  test('should handle cleanup when EventBus is destroyed', () => {
    eventBus.destroy();
    
    // Should not throw when cleanup runs after destroy
    expect(() => {
      eventBus.cleanupOldEvents();
    }).not.toThrow();
  });
});