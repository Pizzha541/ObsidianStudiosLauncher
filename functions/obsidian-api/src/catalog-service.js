const RELEASES_BASE = String(process.env.OBSIDIAN_RELEASES_BASE_URL || 'https://github.com/Pizzha541/testmodpack/releases/download').replace(/\/+$/, '');

function safeSegment(value) {
  return encodeURIComponent(String(value || '').replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 100));
}

function releaseUrl(slug, version, asset) {
  return `${RELEASES_BASE}/${safeSegment(`${slug}-v${version}`)}/${safeSegment(asset)}`;
}

function currentVersion(project, versions) {
  return versions.find((version) => version.$id === project.current_version_id && version.status === 'published') || null;
}

export async function getPublicCatalog(repo) {
  const [projectRows, versionRows, fileRows] = await Promise.all([
    // Private projects remain discoverable so the Launcher can present their
    // access flow. Draft, unlisted and blocked projects never reach clients.
    repo.list('projects', { equal: { visibility: ['public', 'private'], status: 'active' }, limit: 100 }),
    repo.list('project_versions', { equal: { status: 'published' }, limit: 100 }),
    repo.list('project_files', { limit: 100 })
  ]);
  const projects = [];
  for (const project of projectRows) {
    const version = currentVersion(project, versionRows);
    if (!version) continue;
    const files = fileRows.filter((file) => file.version_id === version.$id);
    const archive = files.find((file) => file.$id === version.archive_file_id || file.kind === 'other');
    projects.push({
      id: project.slug,
      name: project.name,
      description: project.summary || '',
      project_version: version.version,
      minecraft_version: version.minecraft_version,
      loader: version.loader,
      loader_version: version.loader_version || '',
      featured: Boolean(project.featured),
      image: project.image_url || (project.hero_file_id ? releaseUrl(project.slug, version.version, `hero-${project.hero_file_id}.webp`) : ''),
      trailer_url: project.trailer_url || '',
      manifest_url: version.manifest_url || '',
      file: archive ? { type: version.archive_format, url: version.archive_url || archive.download_url || releaseUrl(project.slug, version.version, archive.path.split('/').pop()), size: Number(archive.size || 0), sha256: archive.sha256 } : null,
      access: { type: project.access_type || (project.requires_code ? 'code' : 'public'), requires_code: Boolean(project.requires_code), guild_id: project.discord_guild_id || '', role_id: project.discord_role_id || '' },
      changelog: String(version.changelog || '').split(/\r?\n/).filter(Boolean),
      managed_file_count: files.length
    });
  }
  return { schema_version: 2, generated_at: new Date().toISOString(), catalog: { title: 'Obsidian Studios', maintenance: false, message: '' }, projects };
}

export async function getPublicNews(repo) {
  const now = Date.now();
  const rows = await repo.list('news', { equal: { status: ['published', 'scheduled'] }, orderDesc: 'publish_at', limit: 100 });
  const visible = rows.filter((row) => row.status === 'published' || (row.publish_at && Date.parse(row.publish_at) <= now));
  const parse = (value, fallback) => { try { return value ? JSON.parse(value) : fallback; } catch { return fallback; } };
  return { news: visible.map((row) => ({ id: row.slug, status: 'published', featured: Boolean(row.featured), priority: Number(row.priority || 0), type: row.category || 'launcher', title: row.title, summary: row.excerpt || '', content: row.body, publish_at: row.publish_at, image: row.image_url || (row.image_file_id ? `asset:${row.image_file_id}` : ''), project_id: row.project_slug || '', version: row.version || '', action: parse(row.action_json, null), tags: parse(row.tags_json, []) })) };
}

export { releaseUrl };
