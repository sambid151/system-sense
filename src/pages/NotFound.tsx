import { ButtonLink, EmptyState } from '../components/ui';
import { usePageTitle } from '../lib/pageTitle';

export function NotFound() {
  usePageTitle('Page not found');
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
      <EmptyState as="h1" title="Page not found" action={<ButtonLink to="/curriculum">Go to the curriculum</ButtonLink>}>
        This link points to a lesson or lab that does not exist. It may have been renamed.
      </EmptyState>
    </div>
  );
}
