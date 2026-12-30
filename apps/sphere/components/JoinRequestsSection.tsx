import { Button, CampusToastForm, ConfirmAction, ItemCard } from '@campuz360/ui';
import { decideJoinAction } from '../app/actions';

export interface PendingJoinRequest {
  id: string;
  profiles?: { display_name?: string | null } | null;
}

interface JoinRequestsSectionProps {
  communityName: string;
  requests: PendingJoinRequest[];
}

export const JoinRequestsSection = ({ communityName, requests }: JoinRequestsSectionProps) => {
  if (!requests.length) return null;

  return (
    <div className="mb-6 space-y-3">
      <h2 className="text-lg font-extrabold">Join requests</h2>
      {requests.map((membership) => {
        const displayName = membership.profiles?.display_name ?? 'Member';
        return (
          <ItemCard
            key={membership.id}
            accent="#0ea5a4"
            eyebrow="Pending"
            title={displayName}
            actions={
              <div className="flex items-center gap-2">
                <ConfirmAction
                  action={decideJoinAction}
                  fields={{ membershipId: membership.id, decision: 'approve' }}
                  triggerLabel="Approve"
                  triggerAriaLabel={`Approve ${displayName}`}
                  title="Approve join request"
                  description="This lets the person into the community."
                  subject={displayName}
                  subjectMeta={communityName}
                  consequence="They become an active member and can read and post in this community."
                  confirmLabel="Approve member"
                />
                <CampusToastForm
                  action={decideJoinAction}
                  loading="Updating join request..."
                  success={{ title: 'Join request declined', description: 'The person stays outside this community.', tone: 'info' }}
                  error={{ title: 'Could not update join request', description: 'Please try again in a moment.' }}
                >
                  <input type="hidden" name="membershipId" value={membership.id} />
                  <input type="hidden" name="decision" value="reject" />
                  <Button type="submit" size="sm" variant="danger" aria-label={`Decline ${displayName}`}>
                    Decline
                  </Button>
                </CampusToastForm>
              </div>
            }
          />
        );
      })}
    </div>
  );
};
