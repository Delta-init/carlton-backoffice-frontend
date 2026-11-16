import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Checkbox } from '../components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../components/ui/dialog';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import {
  Handshake,
  ArrowUpRight,
  ArrowDownRight,
  TrendingUp,
  Users,
  Loader2,
  Settings2,
  Lock,
  RotateCcw,
} from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const fmtUsd = (n) =>
  `$${(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const StatCard = ({ title, value, icon: Icon, color = 'blue' }) => (
  <Card className="bg-card border shadow-sm">
    <CardContent className="p-4">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">{title}</p>
          <p className="text-2xl font-bold text-foreground font-mono">{value}</p>
        </div>
        <div className={`p-2 rounded-lg ${color === 'green' ? 'bg-green-100' : color === 'red' ? 'bg-red-100' : color === 'yellow' ? 'bg-yellow-100' : 'bg-primary/15'}`}>
          <Icon className={`w-5 h-5 ${color === 'green' ? 'text-green-600' : color === 'red' ? 'text-red-600' : color === 'yellow' ? 'text-yellow-600' : 'text-primary'}`} />
        </div>
      </div>
    </CardContent>
  </Card>
);

// A tag on a transaction means it belongs to another book, so it drops out of
// Partners. This panel decides which tags are the exception. Admin only, and the
// backend rejects any tag no transaction actually carries - exact-match tags like
// "CLT  FREE" (double space) are otherwise easy to mistype into silence.
function TagSettingsDialog({ open, onOpenChange, getAuthHeaders, onSaved }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [available, setAvailable] = useState([]);
  const [exempt, setExempt] = useState([]);
  const [locked, setLocked] = useState([]);
  const [defaults, setDefaults] = useState([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const r = await fetch(`${API_URL}/api/partners/tag-settings`, {
        headers: getAuthHeaders(), credentials: 'include',
      });
      if (!r.ok) throw new Error();
      const d = await r.json();
      setAvailable(d.available_tags || []);
      setExempt(d.exempt_tags || []);
      setLocked(d.locked_tags || []);
      setDefaults(d.default_tags || []);
    } catch {
      setError('Could not load the tag list.');
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  useEffect(() => { if (open) load(); }, [open, load]);

  const toggle = (tag) => {
    if (locked.includes(tag)) return;
    setError('');
    setExempt((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const save = async () => {
    if (exempt.length === 0) {
      setError('Pick at least one tag, or every tagged transaction leaves the section.');
      return;
    }
    setSaving(true);
    try {
      const r = await fetch(`${API_URL}/api/partners/tag-settings`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({ exempt_tags: exempt }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        setError(d.detail || 'Could not save.');
        return;
      }
      setExempt(d.exempt_tags || exempt);
      toast.success('Partners tag visibility updated');
      onOpenChange(false);
      onSaved?.();
    } catch {
      setError('Could not save.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Transaction tag visibility</DialogTitle>
          <DialogDescription>
            Ticked tags stay in Partners. Everything else is attributed to another book
            and is hidden from partner deposits, withdrawals and totals.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-80 overflow-y-auto pr-1">
              {available.map((tag) => {
                const isLocked = locked.includes(tag);
                return (
                  <label
                    key={tag}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-md border ${
                      isLocked
                        ? 'border-dashed border-border bg-muted cursor-default'
                        : 'border-border hover:border-foreground/30 cursor-pointer'
                    }`}
                  >
                    <Checkbox
                      checked={exempt.includes(tag)}
                      disabled={isLocked}
                      onCheckedChange={() => toggle(tag)}
                      data-testid={`tag-toggle-${tag}`}
                    />
                    <span className="font-mono text-xs text-foreground truncate">{tag}</span>
                    {tag.includes('  ') && (
                      <span className="text-[10px] text-muted-foreground shrink-0">double space</span>
                    )}
                    {isLocked && (
                      <Lock
                        className="w-3 h-3 text-muted-foreground ml-auto shrink-0"
                        title="Written automatically on every correction, so it is always exempt"
                      />
                    )}
                  </label>
                );
              })}
            </div>

            {error && <p className="text-sm text-destructive mt-3">{error}</p>}

            <DialogFooter className="mt-4 sm:justify-between items-center gap-3">
              <span className="text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">{exempt.length}</span> of{' '}
                {available.length} tags stay in Partners
              </span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => { setError(''); setExempt(defaults); }}>
                  <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                  Reset
                </Button>
                <Button size="sm" onClick={save} disabled={saving}>
                  {saving && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
                  Save changes
                </Button>
              </div>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function Partners() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [tagSettingsOpen, setTagSettingsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [partners, setPartners] = useState([]);
  const [summary, setSummary] = useState(null);

  // Stable identity: the tag settings dialog depends on it, and a fresh function
  // each render would restart its load effect on every render.
  const getAuthHeaders = useCallback(() => {
    const token = localStorage.getItem('auth_token');
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }, []);

  const fetchSummary = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch(`${API_URL}/api/reports/partner-summary`, {
        headers: getAuthHeaders(), credentials: 'include',
      });
      if (r.ok) {
        const d = await r.json();
        setPartners(d.partners || []);
        setSummary(d.summary || null);
      } else {
        toast.error('Failed to load partner summary');
      }
    } catch {
      toast.error('Failed to load partner summary');
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  useEffect(() => { fetchSummary(); }, [fetchSummary]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Partners</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Deposits, withdrawals, and transactions by partner (client tag)
          </p>
        </div>
        {isAdmin && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setTagSettingsOpen(true)}
            data-testid="partners-tag-settings"
          >
            <Settings2 className="w-4 h-4 mr-1.5" />
            Tag visibility
          </Button>
        )}
      </div>

      {isAdmin && (
        <TagSettingsDialog
          open={tagSettingsOpen}
          onOpenChange={setTagSettingsOpen}
          getAuthHeaders={getAuthHeaders}
          onSaved={fetchSummary}
        />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Partners" value={summary?.total_partners ?? 0} icon={Users} color="blue" />
        <StatCard title="Total Deposits" value={fmtUsd(summary?.total_deposits_usd)} icon={ArrowUpRight} color="green" />
        <StatCard title="Total Withdrawals" value={fmtUsd(summary?.total_withdrawals_usd)} icon={ArrowDownRight} color="red" />
        <StatCard title="Net" value={fmtUsd(summary?.total_net)} icon={TrendingUp} color="blue" />
      </div>

      {partners.length === 0 ? (
        <Card className="bg-card border">
          <CardContent className="p-10 text-center text-muted-foreground">
            <Handshake className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="font-medium text-foreground">No partners visible</p>
            <p className="text-sm mt-1">No client tags exist yet, or your role isn't granted access to any.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {partners.map((p) => (
            <Card
              key={p.tag_id}
              className="bg-card border shadow-sm hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => navigate(`/partners/${p.tag_id}`)}
              data-testid={`partner-card-${p.tag_id}`}
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: p.color || '#94a3b8' }} />
                    <span className="font-semibold text-foreground truncate">{p.name}</span>
                  </div>
                  <Badge variant="outline" className="text-xs shrink-0">{p.transaction_count} txns</Badge>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Deposits</p>
                    <p className="text-sm font-mono font-semibold text-green-600">{fmtUsd(p.total_deposits_usd)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Withdrawals</p>
                    <p className="text-sm font-mono font-semibold text-red-600">{fmtUsd(p.total_withdrawals_usd)}</p>
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-border flex items-center justify-between">
                  <span className="text-xs text-muted-foreground uppercase tracking-wider">Net</span>
                  <span className={`text-sm font-mono font-semibold ${p.net >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {fmtUsd(p.net)}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
