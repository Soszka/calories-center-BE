import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { routes } from './app/app.routes';
import { dataProviders } from './app/core/data-access/providers';
import { Shell } from './app/layout/shell';

bootstrapApplication(Shell, {
  providers: [
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
    ...dataProviders,
  ],
}).catch((error: unknown) => console.error('Could not start Calories Center.', error));
