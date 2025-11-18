<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Democritus-AI Business Model Canvas

A comprehensive financial modeling tool for startups with real-time collaboration powered by Firebase.

View your app in AI Studio: https://ai.studio/apps/drive/1xPesbkfggL6EmLTLNIXFB-zP1qKvoImv

## Features

### 🔄 Real-time Synchronization
- **Multi-user collaboration**: Changes sync instantly across all connected devices
- **Workspace-based**: Isolated workspaces for different teams/projects
- **Share via link**: Share your workspace URL for instant collaboration
- **No authentication required**: Perfect for trusted team environments

### 💼 Business Modeling
- Financial projections and KPI tracking
- Customer engagement pipeline management
- Revenue and burn rate analysis
- Business plan canvas with executive summary

### 📊 Advanced Analytics
- Multi-year financial projections
- Break-even analysis
- ARR (Annual Recurring Revenue) tracking
- Custom salary and cost modeling

## Run Locally

**Prerequisites:** Node.js (v16 or higher)

### Installation

1. **Install dependencies:**
   ```bash
   npm install --legacy-peer-deps
   ```

2. **Start the development server:**
   ```bash
   npm run dev
   ```

3. **Open in browser:**
   Navigate to `http://localhost:5173`

### First Time Setup

When you first open the app:
1. A unique workspace ID will be automatically generated
2. Default data will be loaded from `application.json`
3. Your workspace ID will be added to the URL: `?workspace=ws_xxx`

## Using Workspaces

### Creating a New Workspace

1. Click the menu icon (☰) in the top-right corner
2. Select "Create New Workspace"
3. A fresh workspace with default data will be created

### Sharing a Workspace

1. Click the menu icon (☰) in the top-right corner
2. Select "Share Workspace"
3. The shareable link will be copied to your clipboard
4. Share the link with team members to collaborate in real-time

### Switching Workspaces

Simply navigate to a different workspace URL:
- Your workspace: `http://localhost:5173/?workspace=ws_abc123`
- Team workspace: `http://localhost:5173/?workspace=ws_xyz789`

## Firebase Integration

### Current Setup

The app uses **Firebase Realtime Database** for data persistence and synchronization:

- **Real-time sync**: Changes propagate to all clients within milliseconds
- **Workspace isolation**: Each workspace has its own data path
- **Atomic writes**: Updates are atomic at the workspace level
- **Connection monitoring**: Visual indicators show sync status

### Firebase Configuration

Firebase credentials are in `firebase.ts`. For production deployment:

1. Create your own Firebase project at [Firebase Console](https://console.firebase.google.com/)
2. Enable Realtime Database
3. Update `firebase.ts` with your credentials
4. Deploy security rules: `firebase deploy --only database`

### Security Rules

Current rules (in `database.rules.json`) allow:
- ✅ Public read/write access (for development)
- ✅ Data structure validation
- ✅ Type checking for all fields

**For production**, consider adding:
- Firebase Authentication
- User-specific workspace permissions
- Rate limiting

See [FIREBASE_IMPLEMENTATION.md](FIREBASE_IMPLEMENTATION.md) for detailed information about:
- Concurrent read/write handling
- Security recommendations
- Performance optimization
- Troubleshooting

## Data Management

### Export Data

1. Click menu (☰) → "Export Current Model"
2. Downloads a JSON file with all workspace data
3. File includes: params, engagements, business plan, currency settings

### Import Data

1. Click menu (☰) → "Import Model"
2. Select a previously exported JSON file
3. Data will overwrite current workspace and sync to all clients

### Reset to Defaults

"Create New Workspace" button generates a fresh workspace with default data from `application.json`

## Architecture

### Technology Stack

- **React 19**: UI framework
- **TypeScript**: Type safety
- **Firebase Realtime Database**: Backend & sync
- **Vite**: Build tool
- **Recharts**: Data visualization
- **Tailwind CSS**: Styling (via component classes)

### Key Files

- `App.tsx`: Main application component
- `hooks/useFirebaseSync.ts`: Firebase real-time sync hook
- `firebase.ts`: Firebase initialization
- `types.ts`: TypeScript type definitions
- `database.rules.json`: Firebase security rules

## Concurrent Operations

The Firebase implementation handles concurrent read/write operations:

### ✅ Robust For:
- Multiple users viewing same workspace
- Occasional updates from different users
- Users editing different fields simultaneously
- Network interruptions and reconnections

### ⚠️ Potential Issues:
- Rapid simultaneous edits to the **same field** use last-write-wins
- No operational transforms or conflict resolution UI
- Entire workspace object is updated (not field-level)

### 💡 Recommendations:
For intensive collaborative editing, consider:
- Field-level updates instead of full object writes
- Optimistic locking for critical operations
- Visual indicators when other users are editing

See [FIREBASE_IMPLEMENTATION.md](FIREBASE_IMPLEMENTATION.md) for complete details.

## Development

### Build for Production

```bash
npm run build
```

Output will be in `dist/` directory.

### Preview Production Build

```bash
npm run preview
```

## Troubleshooting

### Changes Not Syncing

1. Check browser console for errors
2. Verify workspace ID in URL
3. Check Firebase Console for database activity
4. Ensure you're not in a private/incognito window blocking Firebase

### Connection Issues

Look for the connection status in the header menu:
- 🟢 "Connected" badge = successfully synced
- Check if Firebase security rules are properly deployed
- Verify network connectivity

### Data Not Loading

1. Check `public/application.json` exists
2. Verify Firebase credentials in `firebase.ts`
3. Check browser console for initialization errors

## Migration from localStorage

**Previous Version**: Data was stored in browser's localStorage

**Current Version**: Data is stored in Firebase Realtime Database

### What Changed:
- ❌ No automatic migration from old localStorage data
- ✅ Export old data (if needed) before updating
- ✅ Import exported data into new workspace

### Benefits:
- ✅ Real-time collaboration
- ✅ Access from any device
- ✅ No data loss on browser cache clear
- ✅ Shareable workspaces

## License

This project is part of the Democritus-AI platform.

## Support

For issues, questions, or feature requests, please refer to:
- [FIREBASE_IMPLEMENTATION.md](FIREBASE_IMPLEMENTATION.md) for technical details
- Firebase Console for database monitoring
- Browser developer console for debugging
