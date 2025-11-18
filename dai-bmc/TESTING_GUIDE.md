# Testing Guide: Firebase Real-time Sync

This guide provides step-by-step instructions for testing the Firebase real-time synchronization implementation.

## Prerequisites

1. **Start the development server**:
   ```bash
   cd dai-bmc
   npm run dev
   ```

2. **Ensure Firebase is configured**:
   - Check that `firebase.ts` has valid credentials
   - Verify `database.rules.json` is deployed to Firebase

## Test 1: Basic Real-time Sync

### Objective
Verify that changes made in one browser window sync to another window in real-time.

### Steps

1. **Open two browser windows**:
   - Window A: `http://localhost:5173`
   - Window B: Copy the full URL from Window A (including `?workspace=ws_xxx`)

2. **Verify workspace ID matches**:
   - Both windows should show the same workspace ID in the menu (☰)
   - Both should show "Connected" badge in green

3. **Test parameter change**:
   - In Window A: Change "Annual Infrastructure Cost" slider
   - In Window B: Verify the value updates automatically (within 1-2 seconds)
   - Check that projections recalculate in both windows

4. **Test customer engagement**:
   - In Window A: Click "Add Customer" and create a new engagement
   - In Window B: Verify the new customer appears in the timeline
   - Verify KPI cards update in both windows

5. **Test business plan edit**:
   - In Window A: Switch to "Executive Summary" tab
   - Edit the "Status" field
   - In Window B: Switch to "Executive Summary" and verify the change

### Expected Results
✅ All changes sync between windows within 1-2 seconds
✅ No errors in browser console
✅ Connection status remains "Connected"

## Test 2: Workspace Isolation

### Objective
Verify that different workspaces maintain separate data.

### Steps

1. **Open Window A**: `http://localhost:5173` (auto-generates workspace ID)
2. **Create a test customer** in Window A
3. **Open Window B**: Click menu → "Create New Workspace"
4. **Verify isolation**:
   - Window B should have a different workspace ID
   - Window B should NOT show the customer from Window A
   - Window B should have default data

### Expected Results
✅ Different workspace IDs in URL
✅ Completely separate data sets
✅ No cross-contamination

## Test 3: Concurrent Writes - Same Field

### Objective
Test behavior when two users edit the same field simultaneously.

### Steps

1. **Open two windows** with the same workspace URL
2. **Simultaneously change the same parameter**:
   - Window A: Set "Annual Infrastructure Cost" to 100000
   - Window B: Set "Annual Infrastructure Cost" to 200000
   - Execute changes as close to simultaneously as possible

3. **Observe final value**:
   - Both windows should converge to the same value
   - The last write wins (timing dependent)

### Expected Results
✅ Both windows show the same final value
✅ No errors or conflicts
⚠️ One user's change may be overwritten (expected behavior)

### Notes
- This is expected "last-write-wins" behavior
- For production, consider adding field-level locking or user indicators
- See FIREBASE_IMPLEMENTATION.md for optimization strategies

## Test 4: Concurrent Writes - Different Fields

### Objective
Verify that simultaneous edits to different fields work correctly.

### Steps

1. **Open two windows** with the same workspace URL
2. **Edit different parameters simultaneously**:
   - Window A: Change "Annual Infrastructure Cost"
   - Window B: Change "Annual Travel Budget"
   - Execute changes at the same time

3. **Verify both changes persist**:
   - Window A should show both changes after sync
   - Window B should show both changes after sync

### Expected Results
✅ Both changes are preserved
✅ No data loss
✅ Both windows show identical state

## Test 5: Offline Behavior

### Objective
Test behavior when a client goes offline and comes back online.

### Steps

1. **Open two windows** with the same workspace URL
2. **In Window A, simulate offline**:
   - Open DevTools (F12)
   - Network tab → Throttling → Offline
   
3. **Make changes in Window A while offline**:
   - Change several parameters
   - Add a customer engagement
   
4. **Verify offline behavior**:
   - Changes should apply locally in Window A
   - Window B should not receive the changes
   - Window A should show disconnected state (no "Connected" badge)

5. **Restore connection**:
   - DevTools → Network → Online
   - Wait 5-10 seconds

6. **Verify sync after reconnection**:
   - Window A should show "Connected" badge again
   - Window B should receive all changes made while A was offline
   - Both windows should show identical state

### Expected Results
✅ Changes queue locally while offline
✅ Changes sync automatically on reconnection
✅ No data loss
✅ Connection status indicators work correctly

## Test 6: Workspace Sharing

### Objective
Test sharing workspace with another user.

### Steps

1. **Create a workspace** with some test data
2. **Click menu → "Share Workspace"**
3. **Verify clipboard**:
   - A shareable link should be copied
   - Format: `http://localhost:5173/?workspace=ws_xxx`

4. **Open shared link in new browser/incognito window**
5. **Verify data loads**:
   - Same workspace ID shown
   - Same data displayed
   - Changes sync between original and shared window

### Expected Results
✅ Link copied successfully
✅ Shared workspace loads same data
✅ Real-time sync works across shared instances

## Test 7: Import/Export

### Objective
Test data export and import functionality.

### Steps

1. **Create test data** in a workspace
2. **Export the model**:
   - Click menu → "Export Current Model"
   - A JSON file should download

3. **Create new workspace**:
   - Click menu → "Create New Workspace"

4. **Import the saved model**:
   - Click menu → "Import Model"
   - Select the exported JSON file

5. **Verify import**:
   - All data should match the exported version
   - Changes should sync to Firebase
   - Other connected clients should receive the imported data

### Expected Results
✅ Export creates valid JSON file
✅ Import loads all data correctly
✅ Imported data syncs to Firebase

## Test 8: High-Frequency Updates

### Objective
Test system behavior under rapid updates.

### Steps

1. **Open two windows** with the same workspace URL
2. **Rapidly move sliders** in Window A:
   - Quickly drag multiple parameter sliders
   - Make 10-20 changes in quick succession

3. **Observe Window B**:
   - Should show updates streaming in
   - May lag slightly but should eventually catch up
   - Final state should match Window A

### Expected Results
✅ All updates eventually sync
✅ No crashes or errors
✅ Final state is consistent
⚠️ Some intermediate values may be skipped (expected optimization)

## Test 9: Large Engagement List

### Objective
Test performance with many customer engagements.

### Steps

1. **Create 20-30 customer engagements**
   - Use varied dates and values
   - Spread across multiple months/years

2. **Verify performance**:
   - Timeline should render smoothly
   - KPI calculations should complete quickly
   - Changes should still sync in real-time

3. **Test in multiple windows**:
   - Changes should sync without lag
   - No memory leaks or slowdowns

### Expected Results
✅ Smooth performance with many engagements
✅ Real-time sync remains responsive
✅ Projections calculate correctly

## Test 10: Security Rules Validation

### Objective
Verify Firebase security rules enforce data structure.

### Steps

1. **Open Firebase Console**:
   - Navigate to Realtime Database
   - Open your workspace path

2. **Try invalid data structure** (via console):
   - Attempt to write invalid data directly
   - Example: Set `conversionRate` to a string instead of number
   - Security rules should reject the write

3. **Verify in app**:
   - App should handle validation gracefully
   - No corrupt data should appear

### Expected Results
✅ Invalid writes are rejected
✅ Data structure remains consistent
✅ Type validation works correctly

## Automated Testing Checklist

For future implementation, consider automating:

- [ ] Basic sync test (selenium/puppeteer)
- [ ] Workspace isolation test
- [ ] Offline/online cycle test
- [ ] Import/export validation
- [ ] Security rules validation (Firebase emulator)
- [ ] Performance benchmarks
- [ ] Load testing (multiple concurrent users)

## Common Issues and Solutions

### Issue: Changes not syncing

**Possible causes**:
- Network issues
- Firebase rules not deployed
- Invalid workspace ID
- Browser blocking Firebase

**Solutions**:
1. Check browser console for errors
2. Verify connection status in menu
3. Refresh page
4. Try in different browser

### Issue: "Connected" badge not showing

**Possible causes**:
- Firebase initialization failed
- Invalid credentials
- Network firewall blocking Firebase

**Solutions**:
1. Check `firebase.ts` configuration
2. Verify Firebase Realtime Database is enabled
3. Check browser network tab for failed requests

### Issue: Data overwritten unexpectedly

**Explanation**:
- This is expected last-write-wins behavior
- Happens when two users edit same field simultaneously

**Solutions** (for production):
1. Implement field-level updates
2. Add optimistic locking
3. Show visual indicators when others are editing

## Performance Benchmarks

Expected performance metrics:

- **Initial load**: < 500ms (with cached data)
- **Write latency**: 100-300ms (round-trip to Firebase)
- **Update propagation**: 50-100ms (to other clients)
- **Data size**: Typical workspace < 100KB
- **Concurrent users**: Tested up to 10 simultaneous users

## Reporting Issues

When reporting issues, include:
1. Browser and version
2. Workspace ID (if relevant)
3. Steps to reproduce
4. Browser console errors
5. Network tab screenshot (if connection issues)
6. Firebase Console error logs

## Success Criteria

The Firebase implementation is considered successful if:

✅ Real-time sync works reliably (< 2 second latency)
✅ Workspace isolation is complete
✅ No data loss during normal operations
✅ Offline/online transitions work smoothly
✅ Performance remains good with realistic data volumes
✅ Security rules enforce data integrity
✅ Sharing and collaboration features work as expected

## Next Steps

After successful testing:

1. **Deploy to production**:
   - Update Firebase credentials for production project
   - Deploy security rules
   - Set up monitoring and alerts

2. **Consider enhancements**:
   - Add Firebase Authentication
   - Implement field-level updates
   - Add conflict resolution UI
   - Enable offline persistence
   - Add activity/audit logging

3. **Monitor in production**:
   - Firebase Console metrics
   - User feedback
   - Performance monitoring
   - Error tracking

