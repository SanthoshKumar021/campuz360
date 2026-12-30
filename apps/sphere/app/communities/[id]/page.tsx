import { redirect } from 'next/navigation';
import { createClient, getUser, getUserPermissions } from '@campuz360/auth/server';
import { shellUrl, NEXUS_LOGIN_PATH } from '@campuz360/auth';
import {
  CampusDateStamp,
  EmptyState,
  ListPagination,
  ListToolbar,
  ModuleChrome,
  PageIntro,
  RichTextView,
  listRange,
  listTotalPages,
  parseListQuery,
} from '@campuz360/ui';
import { CommunityPostCard, type CommunityPost } from '../../../components/CommunityPostCard';
import { JoinRequestsSection, type PendingJoinRequest } from '../../../components/JoinRequestsSection';
import { LeaveCommunityForm } from '../../../components/LeaveCommunityForm';
import { NewPostDrawer } from '../../../components/NewPostDrawer';
import { loadCampusInboxPreview } from '../../../lib/inbox-preview';
import { SPHERE_NAV } from '../../../lib/nav';

export default async function CommunityPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string; pageSize?: string }>;
}) {
  const user = await getUser();
  if (!user) redirect(shellUrl(NEXUS_LOGIN_PATH));
  const { id } = await params;
  const { page, pageSize } = parseListQuery(await searchParams);
  const { from, to } = listRange(page, pageSize);
  const supabase = await createClient();
  const { data: community } = await supabase.from('sphere_communities').select('*').eq('id', id).single();
  const { data, count } = await supabase
    .from('sphere_posts')
    .select('*, sphere_comments(*), profiles:author_id(display_name)', { count: 'exact' })
    .eq('community_id', id)
    .order('created_at', { ascending: false })
    .range(from, to);
  const posts = (data ?? []) as CommunityPost[];
  const totalCount = count ?? 0;
  const totalPages = listTotalPages(totalCount, pageSize);
  if (totalCount > 0 && page > totalPages) {
    redirect(`/communities/${id}?pageSize=${pageSize}&page=${totalPages}`);
  }
  const { data: pending } = await supabase
    .from('sphere_memberships')
    .select('*, profiles:user_id(display_name)')
    .eq('community_id', id)
    .eq('status', 'pending');
  const { data: membership } = await supabase
    .from('sphere_memberships')
    .select('role, status')
    .eq('community_id', id)
    .eq('user_id', user.id)
    .maybeSingle();
  const permissions = await getUserPermissions(user.id);
  const isActiveMember = membership?.status === 'active';
  const canModerate =
    permissions.includes('sphere.moderate') ||
    (membership?.role === 'moderator' && isActiveMember);
  const inbox = await loadCampusInboxPreview(user.id);

  return (
    <ModuleChrome title="Sphere" moduleId="sphere" color="#0ea5a4" homeHref="/sphere" currentPath="/sphere" nav={SPHERE_NAV} permissions={permissions} {...inbox}>
      <PageIntro
        kicker="Sphere"
        title={community?.name ?? 'Community'}
        description="Read posts, join the conversation, and moderate membership requests."
        actions={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            {isActiveMember ? (
              <LeaveCommunityForm communityId={id} communityName={community?.name ?? 'Community'} />
            ) : null}
            <NewPostDrawer communityId={id} />
          </div>
        }
      />
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4 rounded-[28px] border border-line bg-white p-5">
        <RichTextView value={community?.description} className="min-w-0 flex-1 text-mut" />
        {community?.created_at ? (
          <CampusDateStamp value={community.created_at} label="Created" />
        ) : null}
      </div>
      <JoinRequestsSection
        communityName={community?.name ?? 'Community'}
        requests={(pending ?? []) as PendingJoinRequest[]}
      />
      <ListToolbar action={`/sphere/communities/${id}`} pageSize={pageSize} totalCount={totalCount} noun="posts" />
      {!posts.length ? (
        community?.is_private && !isActiveMember ? (
          <EmptyState title="Private community" description="Join this community to view its posts." />
        ) : (
          <EmptyState title="No posts yet" description="Publish the first update for this community." />
        )
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <CommunityPostCard
              key={post.id}
              post={post}
              communityId={id}
              canEdit={canModerate || post.author_id === user.id}
            />
          ))}
        </div>
      )}
      <ListPagination
        pathname={`/sphere/communities/${id}`}
        page={page}
        pageSize={pageSize}
        totalCount={totalCount}
        params={{ pageSize }}
        noun="posts"
      />
    </ModuleChrome>
  );
}
