

import * as React from 'react';
import { DemocritusLogo } from './components/icons';

/**
 * --- How to Configure Your App's Logo ---
 *
 * To change the logo that appears in the top-left corner of the header,
 * you can follow these steps:
 *
 * 1.  (Optional) Create a new SVG icon component.
 *     You can add a new SVG icon to the `components/icons.tsx` file.
 *     Follow the existing format for other icons in that file.
 *
 * 2.  Import your new icon component here.
 *     For example: `import { MyCustomIcon } from './components/icons';`
 *
 * 3.  Change the `AppLogo` assignment below to use your new icon.
 *     For example: `export const AppLogo = MyCustomIcon;`
 *
 * The application will automatically pick up the new logo.
 */
export const AppLogo: React.FC<React.SVGProps<SVGSVGElement>> = DemocritusLogo;