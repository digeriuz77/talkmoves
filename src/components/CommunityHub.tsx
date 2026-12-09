import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  ExternalLink,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  RefreshCw,
  Search,
  Sparkles,
  Upload,
} from 'lucide-react';

const LINKS = {
  uploadForm:
    'https://docs.google.com/forms/d/e/1FAIpQLScDewSIKUwB-uLWW2Y168hk-riFbk0w2-eJULvMTMyKKV4G0A/viewform?usp=sharing&ouid=113312012650990484132',
  sciencePromptCopy:
    'https://docs.google.com/document/d/1nx6lIxDAUKF9z-_MdnlgIOVTxOz2eR5qcg8uA3i6QxQ/copy',
  englishPromptCopy:
    'https://docs.google.com/document/d/1v6zxagyulcpU5NYHGKbCdTXtOiCVfpNpMCaVh-5JU2Y/copy',
  scienceFolder:
    'https://drive.google.com/drive/folders/1rhYpQ3MvqPkokTeDelMiWeam5c7YdMx8fW6Ml9qGvikSxYnnNdU5OZ0xVhRVfc_AATQM0gwi',
  englishFolder:
    'https://drive.google.com/drive/folders/12mNRaeYknz9kAA1VIN33JcVxCBOSMuyi4mrWYrNsTl6KyeRBZv6codq33YBgtUulCo-Al4CU',
};

const KPM_UNITS = [
  'Unit 1: Scientific Skills',
  'Unit 2: Humans',
  'Unit 3: Animals',
  'Unit 4: Plants',
  'Unit 5: Properties of Light',
  'Unit 6: Sound',
  'Unit 7: Energy',
  'Unit 8: Materials',
  'Unit 9: Earth',
  'Unit 10: Machines',
];

interface DriveFileLink {
  url: string;
  fileId: string;
  previewUrl: string;
  thumbnailUrl: string;
}

interface CommunityResourceItem {
  id: string;
  timestamp: string;
  teacherName: string;
  schoolName: string;
  unit: string;
  standardAndTopic: string;
  pageNumbers: string;
  track: 'science' | 'english';
  scienceFiles: DriveFileLink[];
  diagnosticGuide: string;
  quickFireWords: string[];
  targetConnector: string;
  englishFiles: DriveFileLink[];
}

type TrackFilter = 'all' | 'science' | 'english';

export default function CommunityHub() {
  const [items, setItems] = useState<CommunityResourceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [trackFilter, setTrackFilter] = useState<TrackFilter>('all');
  const [unitFilter, setUnitFilter] = useState<string>('all');
  const [query, setQuery] = useState('');

  const loadResources = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        forceRefresh ? '/api/community-resources?refresh=1' : '/api/community-resources',
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not load shared resources.');
      }
      setItems(Array.isArray(data?.items) ? data.items : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach shared resource feed.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadResources(false);
  }, [loadResources]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (trackFilter !== 'all' && item.track !== trackFilter) return false;
      if (unitFilter !== 'all' && item.unit !== unitFilter) return false;
      if (!q) return true;
      const haystack = [
        item.unit,
        item.standardAndTopic,
        item.pageNumbers,
        item.teacherName,
        item.schoolName,
        item.targetConnector,
        item.quickFireWords.join(' '),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [items, trackFilter, unitFilter, query]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="label-section text-terracotta">Sarawak Year 4 DLP Workshop</p>
          <h1 className="heading-editorial mt-0.5">Teacher Co-Creation Hub</h1>
          <p className="text-body mt-1 max-w-2xl">
            Co-create KPM Year 4 Science Concept Cartoons and English Reading &amp; Writing Bridges in
            parallel, then share them with teachers across Sarawak.
          </p>
        </div>
        <a
          href={LINKS.uploadForm}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-2xl border-2 border-[#b84422] bg-terracotta px-4 py-2.5 font-display text-sm font-bold text-white shadow-[0_3px_0_#a33a1b] transition hover:bg-[#c9502d] touch-target"
        >
          <Upload className="h-4 w-4" aria-hidden />
          Upload Resource
          <ExternalLink className="h-3.5 w-3.5 opacity-80" aria-hidden />
        </a>
      </div>

      {/* Prompt Cards & Shared Drive Shortcuts */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {/* Science Track Card */}
        <div className="rounded-2xl border-2 border-[#0F5C6E]/25 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-[#0F5C6E]">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#E6F4F7]">
              <ImageIcon className="h-4 w-4" aria-hidden />
            </span>
            <div>
              <h2 className="font-display text-sm font-bold text-ink">
                Science Teacher: Concept Cartoon
              </h2>
              <p className="text-xs text-ink-muted">1-page A4 Gemini Prompt Card + Shared Folder</p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={LINKS.sciencePromptCopy}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#0F5C6E]/30 bg-[#E6F4F7] px-3 py-1.5 font-display text-xs font-bold text-[#0F5C6E] transition hover:bg-[#d5ecf2]"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden />
              Make a Copy of Prompt Card
              <ExternalLink className="h-3 w-3" aria-hidden />
            </a>
            <a
              href={LINKS.scienceFolder}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-ink/15 bg-parchment-light px-3 py-1.5 font-display text-xs font-semibold text-ink-soft transition hover:border-ink/30 hover:text-ink"
            >
              <FolderOpen className="h-3.5 w-3.5" aria-hidden />
              Science Folder
              <ExternalLink className="h-3 w-3" aria-hidden />
            </a>
          </div>
        </div>

        {/* English Track Card */}
        <div className="rounded-2xl border-2 border-[#1E3A8A]/25 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-[#1E3A8A]">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#EEF2FF]">
              <BookOpen className="h-4 w-4" aria-hidden />
            </span>
            <div>
              <h2 className="font-display text-sm font-bold text-ink">
                English Teacher: Reading &amp; Writing Bridge
              </h2>
              <p className="text-xs text-ink-muted">
                Links to Teach the Cat (S3) &amp; Fact or Fib (Quick-Fire 5)
              </p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={LINKS.englishPromptCopy}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#1E3A8A]/30 bg-[#EEF2FF] px-3 py-1.5 font-display text-xs font-bold text-[#1E3A8A] transition hover:bg-[#e0e7ff]"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden />
              Make a Copy of Prompt Card
              <ExternalLink className="h-3 w-3" aria-hidden />
            </a>
            <a
              href={LINKS.englishFolder}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-ink/15 bg-parchment-light px-3 py-1.5 font-display text-xs font-semibold text-ink-soft transition hover:border-ink/30 hover:text-ink"
            >
              <FolderOpen className="h-3.5 w-3.5" aria-hidden />
              English Folder
              <ExternalLink className="h-3 w-3" aria-hidden />
            </a>
          </div>
        </div>
      </div>

      {/* Live Shared Resource Library */}
      <section className="rounded-2xl border border-ink/12 bg-white/90 p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-terracotta" aria-hidden />
            <h2 className="font-display text-base font-bold text-ink">
              Shared Sarawak Resource Library
            </h2>
            <span className="rounded-full bg-parchment-dark px-2 py-0.5 font-display text-xs font-bold text-ink-soft tabular-nums">
              {filteredItems.length}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void loadResources(true)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-ink/15 bg-parchment-light px-3 py-1.5 font-display text-xs font-semibold text-ink-soft transition hover:border-ink/30 hover:text-ink disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden />
            Refresh
          </button>
        </div>

        {/* Filter Bar */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-ink/15 bg-parchment-light p-0.5">
            {(
              [
                ['all', 'All'],
                ['science', 'Science Cartoons'],
                ['english', 'English Bridges'],
              ] as Array<[TrackFilter, string]>
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setTrackFilter(val)}
                className={`rounded-lg px-2.5 py-1 font-display text-xs font-bold transition ${
                  trackFilter === val
                    ? 'bg-terracotta text-white shadow-sm'
                    : 'text-ink-soft hover:text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by KPM Unit"
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
            className="rounded-xl border border-ink/15 bg-white px-2.5 py-1.5 font-body text-xs font-semibold text-ink"
          >
            <option value="all">All KPM Year 4 Units</option>
            {KPM_UNITS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>

          <div className="relative min-w-[180px] flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
              aria-hidden
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search standard, topic, school, or word..."
              className="w-full rounded-xl border border-ink/15 bg-white py-1.5 pr-3 pl-8 text-xs text-ink placeholder:text-ink-muted focus:border-terracotta focus:outline-none"
            />
          </div>
        </div>

        {/* Status / Results */}
        {error ? (
          <div className="mt-4 rounded-xl border border-terracotta/30 bg-terracotta-bg/60 p-3 text-xs text-ink">
            <p className="font-bold text-terracotta">Could not load live submissions</p>
            <p className="mt-0.5 text-ink-soft">{error}</p>
          </div>
        ) : loading && items.length === 0 ? (
          <div className="mt-6 py-8 text-center text-xs font-semibold text-ink-muted">
            Loading teacher-created resources from the Shared Drive sheet...
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-ink/20 bg-parchment-light/70 p-6 text-center">
            <p className="font-display text-sm font-bold text-ink">
              {items.length === 0
                ? 'No workshop resources uploaded yet'
                : 'No resources match your current filter'}
            </p>
            <p className="mx-auto mt-1 max-w-md text-xs text-ink-muted">
              {items.length === 0
                ? 'Once teachers submit Science Concept Cartoons or English Bridges through the Upload Form, they will appear here automatically.'
                : 'Try clearing the search box or switching back to All Units.'}
            </p>
            {items.length === 0 ? (
              <a
                href={LINKS.uploadForm}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-terracotta px-3.5 py-2 font-display text-xs font-bold text-white transition hover:bg-[#c9502d]"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden />
                Submit the First Resource
              </a>
            ) : null}
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {filteredItems.map((item) => {
              const isScience = item.track === 'science';
              const files = isScience ? item.scienceFiles : item.englishFiles;
              return (
                <article
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-ink/12 bg-parchment-light/50 p-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-display text-[11px] font-bold ${
                          isScience
                            ? 'bg-[#E6F4F7] text-[#0F5C6E]'
                            : 'bg-[#EEF2FF] text-[#1E3A8A]'
                        }`}
                      >
                        {isScience ? 'Science Cartoon' : 'English Bridge'}
                      </span>
                      {item.unit ? (
                        <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-ink-soft">
                          {item.unit}
                        </span>
                      ) : null}
                      {item.pageNumbers ? (
                        <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-ink-muted">
                          p. {item.pageNumbers}
                        </span>
                      ) : null}
                    </div>

                    <h3 className="mt-2 font-display text-sm font-bold text-ink">
                      {item.standardAndTopic || 'Untitled KPM Resource'}
                    </h3>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {[item.teacherName, item.schoolName].filter(Boolean).join(' • ') ||
                        'Sarawak Teacher Pair'}
                    </p>

                    {/* English Quick-Fire 5 words & connector */}
                    {!isScience && (item.quickFireWords.length > 0 || item.targetConnector) ? (
                      <div className="mt-2.5 space-y-1.5 rounded-xl bg-white p-2.5 text-xs">
                        {item.targetConnector ? (
                          <p className="text-ink-soft">
                            <span className="font-bold text-[#1E3A8A]">Connector:</span>{' '}
                            {item.targetConnector}
                          </p>
                        ) : null}
                        {item.quickFireWords.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {item.quickFireWords.map((w) => (
                              <span
                                key={w}
                                className="rounded-md bg-[#EEF2FF] px-1.5 py-0.5 text-[11px] font-semibold text-[#1E3A8A]"
                              >
                                {w}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ) : null}

                    {/* Science Diagnostic Guide */}
                    {isScience && item.diagnosticGuide ? (
                      <details className="mt-2.5 rounded-xl bg-white px-2.5 py-2 text-xs">
                        <summary className="cursor-pointer font-display font-bold text-[#0F5C6E]">
                          Teacher Diagnostic Guide
                        </summary>
                        <p className="mt-1.5 whitespace-pre-wrap text-ink-soft">
                          {item.diagnosticGuide}
                        </p>
                      </details>
                    ) : null}
                  </div>

                  {/* File Links */}
                  {files.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-2 border-t border-ink/10 pt-2.5">
                      {files.map((file, idx) => (
                        <a
                          key={file.url}
                          href={file.previewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-display text-xs font-bold text-white transition ${
                            isScience
                              ? 'bg-[#0F5C6E] hover:bg-[#0c4a59]'
                              : 'bg-[#1E3A8A] hover:bg-[#172e6e]'
                          }`}
                        >
                          {isScience ? (
                            <ImageIcon className="h-3.5 w-3.5" aria-hidden />
                          ) : (
                            <FileText className="h-3.5 w-3.5" aria-hidden />
                          )}
                          {files.length > 1 ? `Open File ${idx + 1}` : 'Open Resource'}
                          <ExternalLink className="h-3 w-3 opacity-80" aria-hidden />
                        </a>
                      ))}
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </motion.div>
  );
}
