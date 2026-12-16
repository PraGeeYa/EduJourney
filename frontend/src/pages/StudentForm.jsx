import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { UserPlus, Save, Camera } from 'lucide-react';
import api, { errMsg } from '../api/client';
import { useApp } from '../context/AppContext';
import { Avatar, Card, Field, PageHeader, Spinner } from '../components/ui';

// Identification form sections – used by the form and by the printable identification sheet
export const ID_SECTIONS = [
  {
    title: 'Personal details',
    fields: [
      { name: 'admission_no', label: 'Admission number', required: true },
      { name: 'admission_date', label: 'Admission date', type: 'date' },
      { name: 'full_name', label: 'Full name', required: true, full: true },
      { name: 'name_with_initials', label: 'Name with initials' },
      { name: 'date_of_birth', label: 'Date of birth', type: 'date' },
      { name: 'gender', label: 'Gender', type: 'select', options: ['Male', 'Female'] },
      { name: 'birth_cert_no', label: 'Birth certificate no' },
      { name: 'religion', label: 'Religion', type: 'select', options: ['Buddhism', 'Hinduism', 'Islam', 'Christianity', 'Other'] },
      { name: 'nationality', label: 'Nationality' },
      { name: 'address', label: 'Home address', type: 'textarea', full: true },
      { name: 'previous_school', label: 'Previous school' },
    ],
  },
  {
    title: 'Parents & guardian',
    fields: [
      { name: 'father_name', label: "Father's name" },
      { name: 'mother_name', label: "Mother's name" },
      { name: 'guardian_name', label: 'Guardian name' },
      { name: 'guardian_relation', label: 'Relationship', type: 'select', options: ['Mother', 'Father', 'Grandparent', 'Relative', 'Other'] },
      { name: 'guardian_phone', label: 'Phone number', type: 'tel' },
      { name: 'guardian_phone2', label: 'Second phone', type: 'tel' },
      { name: 'guardian_email', label: 'Email', type: 'email' },
      { name: 'guardian_occupation', label: 'Occupation' },
      { name: 'emergency_contact', label: 'Emergency contact (name & phone)', full: true },
    ],
  },
  {
    title: 'Health & learning needs',
    fields: [
      { name: 'blood_group', label: 'Blood group', type: 'select', options: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] },
      { name: 'medical_notes', label: 'Medical conditions / allergies', type: 'textarea', full: true },
      { name: 'special_needs', label: 'Special learning needs', type: 'textarea', full: true },
    ],
  },
];

export default function StudentForm() {
  const { id } = useParams();
  const { yearId, t } = useApp();
  const navigate = useNavigate();
  const [form, setForm] = useState({ nationality: 'Sri Lankan' });
  const [loading, setLoading] = useState(!!id);
  const [saving, setSaving] = useState(false);
  const [photo, setPhoto] = useState(null);

  useEffect(() => {
    if (!id) return;
    api
      .get(`/students/${id}`)
      .then((r) => setForm(r.data))
      .catch((e) => toast.error(errMsg(e)))
      .finally(() => setLoading(false));
  }, [id]);

  const set = (name) => (e) => setForm((f) => ({ ...f, [name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const r = id ? await api.put(`/students/${id}`, form) : await api.post('/students', form, { params: { yearId } });
      const sid = r.data.id;
      if (photo) {
        const fd = new FormData();
        fd.append('photo', photo);
        await api.post(`/students/${sid}/photo`, fd);
      }
      toast.success(id ? t('Student updated') : t('Student added'));
      navigate(`/students/${sid}`);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner />;

  return (
    <form onSubmit={submit}>
      <PageHeader title={id ? `${t('Edit')} – ${form.full_name || ''}` : t('Add new student')} subtitle={t('Student identification form')} icon={UserPlus}>
        <button type="button" className="btn-secondary" onClick={() => navigate(-1)}>
          {t('cancel')}
        </button>
        <button className="btn-primary" disabled={saving}>
          <Save size={16} /> {saving ? t('Saving…') : t('Save student')}
        </button>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <Card className="h-fit">
          <div className="flex flex-col items-center text-center">
            {photo ? (
              <img src={URL.createObjectURL(photo)} alt="" className="h-32 w-32 rounded-full object-cover" />
            ) : (
              <Avatar student={{ ...form, full_name: form.full_name || '?' }} size={128} />
            )}
            <label className="btn-secondary mt-4 cursor-pointer">
              <Camera size={16} /> {t('Choose photo')}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => setPhoto(e.target.files[0])} />
            </label>
            <p className="mt-2 text-xs text-slate-400">{t('JPG or PNG, up to 10 MB. Stored privately.')}</p>
          </div>
        </Card>

        <div className="space-y-6">
          {ID_SECTIONS.map((sec) => (
            <Card key={sec.title} title={t(sec.title)}>
              <div className="grid gap-4 sm:grid-cols-2">
                {sec.fields.map((f) => (
                  <Field key={f.name} label={t(f.label) + (f.required ? ' *' : '')} className={f.full ? 'sm:col-span-2' : ''}>
                    {f.type === 'select' ? (
                      <select className="input" value={form[f.name] || ''} onChange={set(f.name)}>
                        <option value="">{t('Select…')}</option>
                        {f.options.map((o) => (
                          <option key={o} value={o}>
                            {t(o)}
                          </option>
                        ))}
                      </select>
                    ) : f.type === 'textarea' ? (
                      <textarea className="input min-h-[80px]" value={form[f.name] || ''} onChange={set(f.name)} />
                    ) : (
                      <input className="input" type={f.type || 'text'} value={form[f.name] || ''} onChange={set(f.name)} required={f.required} />
                    )}
                  </Field>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </div>
    </form>
  );
}
