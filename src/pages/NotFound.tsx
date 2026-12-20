import { ButtonLink, EmptyState } from '../components/ui';

export function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
      <EmptyState title="Page not found" action={<ButtonLink to="/curriculum">Go to the curriculum</ButtonLink>}>
        This link points to a lesson or lab that does not exist. It may have been renamed.
      </EmptyState>
    </div>
  );
}
