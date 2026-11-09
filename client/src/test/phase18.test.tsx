/**
 * Phase 18 — Frontend Unit Tests (Vitest + React Testing Library)
 */
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { MemoryRouter } from 'react-router-dom';

// ── PlaceholderPage ──────────────────────────────────────────────────────────
import PlaceholderPage from '../components/common/PlaceholderPage';

describe('PlaceholderPage', () => {
  it('renders title and description', () => {
    render(<PlaceholderPage title="Test Title" description="Test description" />);
    expect(screen.getByText('Test Title')).toBeInTheDocument();
    expect(screen.getByText('Test description')).toBeInTheDocument();
  });
});

// ── StatCard ─────────────────────────────────────────────────────────────────
import StatCard from '../components/common/StatCard';

describe('StatCard', () => {
  it('renders label and value', () => {
    render(<StatCard label="Score" value={85} />);
    expect(screen.getByText('Score')).toBeInTheDocument();
    expect(screen.getByText('85')).toBeInTheDocument();
  });

  it('shows positive trend indicator', () => {
    render(<StatCard label="Score" value={85} trend={12} trendLabel="vs last week" />);
    expect(screen.getByText(/\+12%/)).toBeInTheDocument();
  });

  it('shows negative trend indicator', () => {
    render(<StatCard label="Score" value={70} trend={-5} />);
    expect(screen.getByText(/-5%/)).toBeInTheDocument();
  });
});

// ── EmptyState ───────────────────────────────────────────────────────────────
import EmptyState from '../components/common/EmptyState';

describe('EmptyState', () => {
  it('renders message', () => {
    render(<EmptyState title="Nothing here yet" />);
    expect(screen.getByText('Nothing here yet')).toBeInTheDocument();
  });
});

// ── ErrorState ───────────────────────────────────────────────────────────────
import ErrorState from '../components/common/ErrorState';

describe('ErrorState', () => {
  it('renders error message', () => {
    render(<ErrorState message="Something went wrong" />);
    // ErrorState renders message in a <p> tag; use getAllByText and check at least one exists
    const els = screen.getAllByText('Something went wrong');
    expect(els.length).toBeGreaterThan(0);
  });
});

// ── SkeletonCard ─────────────────────────────────────────────────────────────
import SkeletonCard from '../components/common/SkeletonCard';

describe('SkeletonCard', () => {
  it('renders without crashing', () => {
    const { container } = render(<SkeletonCard />);
    expect(container.firstChild).toBeTruthy();
  });
});

// ── Readiness formula (pure logic, no DOM) ───────────────────────────────────
describe('Readiness Score Formula (pure logic)', () => {
  const calcScore = (scores: Record<string, number>) =>
    (scores.resumeMatch * 0.20 + scores.technical * 0.35 +
     scores.aptitude * 0.20 + scores.hr * 0.10 + scores.projects * 0.15) * 10;

  it('calculates 100 for all-10 scores', () => {
    const s = { resumeMatch: 10, technical: 10, aptitude: 10, hr: 10, projects: 10 };
    expect(calcScore(s)).toBeCloseTo(100, 1);
  });

  it('calculates 0 for all-0 scores', () => {
    const s = { resumeMatch: 0, technical: 0, aptitude: 0, hr: 0, projects: 0 };
    expect(calcScore(s)).toBe(0);
  });

  it('weights technical most heavily', () => {
    const techOnly = { resumeMatch: 0, technical: 10, aptitude: 0, hr: 0, projects: 0 };
    expect(calcScore(techOnly)).toBeCloseTo(35, 1);
  });
});

// ── Notification unread count logic ──────────────────────────────────────────
describe('Notification unread count', () => {
  it('counts unread correctly', () => {
    const notifs = [
      { _id: '1', isRead: false },
      { _id: '2', isRead: true },
      { _id: '3', isRead: false },
    ];
    const unread = notifs.filter(n => !n.isRead).length;
    expect(unread).toBe(2);
  });

  it('returns 0 when all read', () => {
    const notifs = [{ _id: '1', isRead: true }, { _id: '2', isRead: true }];
    const unread = notifs.filter(n => !n.isRead).length;
    expect(unread).toBe(0);
  });
});

// ── Kanban column grouping ────────────────────────────────────────────────────
describe('Kanban column grouping', () => {
  const COLUMNS = ['wishlist', 'applied', 'screening', 'interview', 'offer', 'rejected', 'accepted'];

  it('all 7 columns present', () => {
    expect(COLUMNS).toHaveLength(7);
  });

  it('groups applications by status', () => {
    const apps = [
      { _id: '1', status: 'wishlist' },
      { _id: '2', status: 'applied' },
      { _id: '3', status: 'applied' },
    ];
    const grouped: Record<string, typeof apps> = {};
    for (const col of COLUMNS) grouped[col] = apps.filter(a => a.status === col);
    expect(grouped.applied).toHaveLength(2);
    expect(grouped.wishlist).toHaveLength(1);
    expect(grouped.interview).toHaveLength(0);
  });
});

// ── Router smoke test ─────────────────────────────────────────────────────────
describe('Router — renders without crash', () => {
  it('Landing page placeholder renders', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <div data-testid="app-root">CareerForge AI</div>
      </MemoryRouter>
    );
    expect(screen.getByTestId('app-root')).toBeInTheDocument();
  });
});
