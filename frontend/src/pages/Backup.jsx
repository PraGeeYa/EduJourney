import { useState } from 'react';
import toast from 'react-hot-toast';
import { DatabaseBackup, Download, Upload, ShieldCheck, AlertTriangle } from 'lucide-react';
import api, { download, errMsg } from '../api/client';
import { useApp } from '../context/AppContext';
import { Card, PageHeader } from '../components/ui';
import { fmtDateTime } from '../utils/useFetch';

export default function Backup() {
  const { loadYears, loadSettings, t } = useApp();
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState('');

  const backup = async () => {
    try {
      const stamp = new Date().toLocaleString('sv').slice(0, 16).replace(/[: ]/g, '-');
      await download('/backup', `edujourney-backup-${stamp}.json`);
      localStorage.setItem('last_backup', new Date().toISOString());
      toast.success(t('Backup downloaded – keep it somewhere safe'));
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const restore = async () => {
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const r = await api.post('/restore', fd);
      const n = r.data.counts.students;
      toast.success(t('Restored successfully ({n} students)', { n }));
      await loadYears();
      await loadSettings();
      setFile(null);
      setConfirm('');
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const last = localStorage.getItem('last_backup');

  return (
    <>
      <PageHeader title={t('backup')} subtitle={t("Protect your students' information")} icon={DatabaseBackup} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-600">
            <ShieldCheck size={24} />
          </div>
          <h3 className="text-lg font-bold">{t('Download a backup')}</h3>
          <p className="mb-4 mt-1 text-sm text-slate-500">
            {t('Saves all students, marks, attendance, lesson plans, notes and settings in one file. Do this every week and keep a copy on a USB drive or Google Drive.')}
          </p>
          <p className="mb-4 text-xs text-slate-400">{t('Last backup from this browser')}: {last ? fmtDateTime(last) : t('never')}</p>
          <p className="mb-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
            {t('Photos and portfolio files are stored in the backend/uploads folder. Copy that folder too when you back up.')}
          </p>
          <button className="btn-primary" onClick={backup}>
            <Download size={16} /> {t('Download backup')}
          </button>
        </Card>

        <Card>
          <div className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-amber-50 text-amber-600">
            <AlertTriangle size={24} />
          </div>
          <h3 className="text-lg font-bold">{t('Restore from a backup')}</h3>
          <p className="mb-4 mt-1 text-sm text-slate-500">
            <b className="text-rose-600">{t('This replaces ALL current data')}</b> {t('with the data in the backup file. Download a fresh backup first if you are unsure.')}
          </p>
          <input type="file" accept=".json" className="input mb-3" onChange={(e) => setFile(e.target.files[0])} />
          {file && (
            <input className="input mb-3" placeholder={t('Type "RESTORE" to confirm')} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          )}
          <button className="btn-danger" disabled={!file || confirm !== 'RESTORE' || busy} onClick={restore}>
            <Upload size={16} /> {busy ? t('Restoring…') : t('Restore backup')}
          </button>
        </Card>
      </div>
    </>
  );
}
