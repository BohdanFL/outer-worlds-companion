import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { AlertTriangle, Trash2, Upload, User, X } from 'lucide-react';
import {
  ACCENT_COLORS,
  CORPORATIONS,
  FOOL_BLOCKED_COUNT,
  getArchetypesForGender,
  getProfessionName,
  getTraitName,
  MAIN_SKILLS,
  MAX_ARMOR,
  PROFESSIONS,
  resolveCharacterGender,
  TRAITS,
} from '../../domain/constants';
import {
  calculateMaxHp,
  createEmptyMainSkills,
  createEmptySubSkills,
  validateTraitsSoft,
} from '../../domain/rules';
import type {
  CharacterDoc,
  CharacterGender,
  CorporationId,
  MainSkillId,
  ProfessionId,
  TraitId,
} from '../../domain/types';
import { compressImageToWebpDataUrl } from '../../utils/imageCompress';

interface CharacterFormModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  isGm: boolean;
  initialCharacter?: CharacterDoc;
  onClose: () => void;
  onSave: (character: CharacterDoc) => Promise<void>;
  onDelete?: (characterId: string) => Promise<void>;
}

function slugifyId(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-zа-яіїєґ0-9]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return `${base || 'character'}-${Date.now().toString(36)}`;
}

export function CharacterFormModal({
  isOpen,
  mode,
  isGm,
  initialCharacter,
  onClose,
  onSave,
  onDelete,
}: CharacterFormModalProps) {
  const [name, setName] = useState('');
  const [gender, setGender] = useState<CharacterGender>('male');
  const [professionId, setProfessionId] = useState<ProfessionId>('electrician');
  const [archetype, setArchetype] = useState('');
  const [traitIds, setTraitIds] = useState<TraitId[]>([]);
  const [blockedMainSkills, setBlockedMainSkills] = useState<MainSkillId[]>([]);
  const [corporation, setCorporation] = useState<CorporationId>('hephaestos');
  const [accentColor, setAccentColor] = useState<string>(ACCENT_COLORS[0].value);
  const [xp, setXp] = useState(0);
  const [bits, setBits] = useState(0);
  const [armor, setArmor] = useState(0);
  const [hpCurrent, setHpCurrent] = useState(15);
  const [biography, setBiography] = useState('');
  const [biometrics, setBiometrics] = useState('');
  const [portraitUrl, setPortraitUrl] = useState('');
  const [signatureUrl, setSignatureUrl] = useState('');
  const [hasFingerprint, setHasFingerprint] = useState(false);

  const [uploadingPortrait, setUploadingPortrait] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setConfirmDelete(false);
    if (mode === 'edit' && initialCharacter) {
      setName(initialCharacter.name);
      setGender(resolveCharacterGender(initialCharacter));
      setProfessionId(initialCharacter.professionId);
      setArchetype(initialCharacter.archetype);
      setTraitIds(initialCharacter.traitIds);
      setBlockedMainSkills(initialCharacter.blockedMainSkills);
      setCorporation(initialCharacter.corporation);
      setAccentColor(initialCharacter.accentColor || ACCENT_COLORS[0].value);
      setXp(initialCharacter.xp);
      setBits(initialCharacter.bits);
      setArmor(initialCharacter.armor);
      setHpCurrent(initialCharacter.hpCurrent);
      setBiography(initialCharacter.biography);
      setBiometrics(initialCharacter.biometrics);
      setPortraitUrl(initialCharacter.portraitUrl ?? '');
      setSignatureUrl(initialCharacter.signatureUrl ?? '');
      setHasFingerprint(Boolean(initialCharacter.hasFingerprint));
    } else {
      setName('');
      setGender('male');
      setProfessionId('electrician');
      setArchetype('');
      setTraitIds([]);
      setBlockedMainSkills([]);
      setCorporation('hephaestos');
      setAccentColor(ACCENT_COLORS[0].value);
      setXp(0);
      setBits(0);
      setArmor(0);
      setHpCurrent(15);
      setBiography('');
      setBiometrics('');
      setPortraitUrl('');
      setSignatureUrl('');
      setHasFingerprint(false);
    }
  }, [isOpen, mode, initialCharacter]);

  if (!isOpen) return null;

  const computedMaxHp = calculateMaxHp(traitIds);
  const softWarnings = validateTraitsSoft(traitIds, blockedMainSkills);
  const hasFool = traitIds.includes('fool');

  const toggleTrait = (id: TraitId) => {
    setTraitIds((prev) => {
      const next = prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id];
      if (mode === 'create') {
        setHpCurrent(calculateMaxHp(next));
      }
      return next;
    });
  };

  const toggleBlockedSkill = (id: MainSkillId) => {
    setBlockedMainSkills((prev) => {
      if (prev.includes(id)) return prev.filter((s) => s !== id);
      if (prev.length >= FOOL_BLOCKED_COUNT) return prev;
      return [...prev, id];
    });
  };

  const handleFileUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    target: 'portrait' | 'signature',
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploadingPortrait(true);
    try {
      const dataUrl = await compressImageToWebpDataUrl(file, {
        maxDimension: target === 'portrait' ? 440 : 320,
        quality: 0.8,
      });
      if (target === 'portrait') setPortraitUrl(dataUrl);
      else setSignatureUrl(dataUrl);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Не вдалося обробити зображення.');
    } finally {
      setUploadingPortrait(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Вкажіть ім’я персонажа.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const now = Date.now();
      const doc: CharacterDoc =
        mode === 'edit' && initialCharacter
          ? {
              ...initialCharacter,
              name: trimmedName,
              gender,
              professionId,
              archetype: archetype.trim(),
              traitIds,
              blockedMainSkills: hasFool ? blockedMainSkills : [],
              corporation,
              accentColor,
              xp: Math.max(0, xp),
              bits: Math.max(0, bits),
              armor: Math.max(0, Math.min(MAX_ARMOR, armor)),
              hpCurrent: Math.max(0, Math.min(computedMaxHp + 10, hpCurrent)),
              biography,
              biometrics,
              portraitUrl: portraitUrl.trim() || undefined,
              signatureUrl: signatureUrl.trim() || undefined,
              hasFingerprint,
              updatedAt: now,
            }
          : {
              id: slugifyId(trimmedName),
              name: trimmedName,
              gender,
              professionId,
              archetype: archetype.trim(),
              traitIds,
              blockedMainSkills: hasFool ? blockedMainSkills : [],
              corporation,
              accentColor,
              xp: Math.max(0, xp),
              bits: Math.max(0, bits),
              armor: Math.max(0, Math.min(MAX_ARMOR, armor)),
              hpCurrent: Math.max(0, Math.min(computedMaxHp, hpCurrent)),
              biography,
              biometrics,
              portraitUrl: portraitUrl.trim() || undefined,
              signatureUrl: signatureUrl.trim() || undefined,
              hasFingerprint,
              injuries: [],
              inventory: '',
              notes: '',
              lockedMainSkills: createEmptyMainSkills(),
              lockedSubSkills: createEmptySubSkills(),
              createdAt: now,
              updatedAt: now,
            };

      await onSave(doc);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Помилка збереження анкети.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-5">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded border-2 border-[#1b1a17] bg-[#faf7f0] shadow-2xl">
        <div className="flex items-center justify-between border-b-2 border-[#1b1a17] bg-[#1e2629] px-5 py-3 text-[#faf7f0]">
          <h2 className="font-display text-lg font-bold uppercase tracking-wider text-[#e8a317]">
            {mode === 'create' ? 'Нова анкета працівника Halcyon' : `Редагування: ${initialCharacter?.name}`}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-[#faf7f0]/25 p-1 hover:bg-[#faf7f0]/15"
            aria-label="Закрити"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-5 overflow-y-auto p-5 font-mono text-xs">
          {/* Portrait + Primary Identity */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
            <div className="flex flex-col items-center gap-2 sm:col-span-4">
              <div className="ornate-border h-40 w-32 overflow-hidden bg-[#d8d0c1]">
                {portraitUrl ? (
                  <img src={portraitUrl} alt="Прев’ю портрета" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[#1b1a17]/35">
                    <User className="h-12 w-12" />
                  </div>
                )}
              </div>

              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-[#1b1a17]/40 bg-white px-2.5 py-1.5 font-semibold hover:bg-[#f2e8d5]">
                <Upload className="h-3.5 w-3.5" />
                {uploadingPortrait ? 'Стиснення...' : 'Фото з пристрою'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, 'portrait')}
                  className="hidden"
                />
              </label>

              <input
                type="text"
                value={portraitUrl.startsWith('data:') ? '' : portraitUrl}
                onChange={(e) => setPortraitUrl(e.target.value)}
                placeholder="Або URL портрета..."
                className="w-full rounded border border-[#1b1a17]/30 bg-white px-2 py-1 text-[11px]"
              />
            </div>

            <div className="space-y-3 sm:col-span-8">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                <div className="sm:col-span-7">
                  <label className="mb-1 block font-bold uppercase">Ім’я персонажа *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Наприклад: Гріша Ковшовий"
                    className="w-full rounded border-2 border-[#1b1a17] bg-white px-3 py-2 text-sm font-bold"
                  />
                </div>

                <div className="sm:col-span-5">
                  <label className="mb-1 block font-bold uppercase">Стать (граматичний рід)</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['male', 'Чоловіча'],
                        ['female', 'Жіноча'],
                      ] as const
                    ).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setGender(value)}
                        className={`rounded border-2 px-2 py-2 text-xs font-bold transition ${
                          gender === value
                            ? 'border-[#1b1a17] bg-[#1e2629] text-[#e8a317]'
                            : 'border-[#1b1a17]/30 bg-white text-[#1b1a17]/80 hover:bg-[#f2e8d5]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold uppercase">Професія</label>
                  <select
                    value={professionId}
                    onChange={(e) => setProfessionId(e.target.value as ProfessionId)}
                    className="w-full rounded border border-[#1b1a17]/40 bg-white px-2.5 py-2"
                  >
                    {PROFESSIONS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {getProfessionName(p, gender)} ({p.bonusText})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-bold uppercase">Архетип</label>
                  <input
                    type="text"
                    list="ow-archetypes"
                    value={archetype}
                    onChange={(e) => setArchetype(e.target.value)}
                    placeholder="Оберіть або впишіть власний..."
                    className="w-full rounded border border-[#1b1a17]/40 bg-white px-2.5 py-2"
                  />
                  <datalist id="ow-archetypes">
                    {getArchetypesForGender(gender).map((a) => (
                      <option key={a} value={a} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold uppercase">Корпорація (печатка)</label>
                  <select
                    value={corporation}
                    onChange={(e) => setCorporation(e.target.value as CorporationId)}
                    className="w-full rounded border border-[#1b1a17]/40 bg-white px-2.5 py-2"
                  >
                    {CORPORATIONS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-bold uppercase">Колір поділок навичок</label>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {ACCENT_COLORS.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => setAccentColor(c.value)}
                        title={c.label}
                        className={`h-7 w-7 rounded-full border-2 transition ${
                          accentColor === c.value
                            ? 'scale-110 border-[#1b1a17] ring-2 ring-[#e8a317]'
                            : 'border-[#1b1a17]/30'
                        }`}
                        style={{ backgroundColor: c.value }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Traits */}
          <div className="rounded border border-[#1b1a17]/25 bg-white/70 p-3.5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold uppercase">
                Риси (1 позитивна або 2 позитивні + 1 негативна)
              </span>
              <span className="rounded bg-[#1e4e5f]/15 px-2 py-0.5 font-bold text-[#1e4e5f]">
                Макс. ОЗ: {computedMaxHp}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {TRAITS.map((t) => {
                const selected = traitIds.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => toggleTrait(t.id)}
                    className={`rounded border p-2 text-left transition ${
                      selected
                        ? t.polarity === 'negative'
                          ? 'border-red-600 bg-red-100/90 text-red-950'
                          : 'border-[#1e4e5f] bg-[#1e4e5f]/15 text-[#1b1a17]'
                        : 'border-[#1b1a17]/20 bg-white hover:bg-[#f2e8d5]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 font-bold">
                      <span>{getTraitName(t, gender)}</span>
                      <span className="text-[10px] uppercase opacity-65">
                        {t.polarity === 'positive' ? '+' : '−'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] opacity-80">{t.description}</p>
                  </button>
                );
              })}
            </div>

            {hasFool && (
              <div className="mt-3 rounded border border-red-400 bg-red-50/80 p-3">
                <p className="mb-2 font-bold text-red-950">
                  Риса «{getTraitName('fool', gender)}» — оберіть 3 заблоковані основні навички ({blockedMainSkills.length}/3):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {MAIN_SKILLS.map((s) => {
                    const checked = blockedMainSkills.includes(s.id);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => toggleBlockedSkill(s.id)}
                        className={`rounded border px-2.5 py-1 text-xs font-bold transition ${
                          checked
                            ? 'border-red-700 bg-red-700 text-white'
                            : 'border-red-300 bg-white text-red-900 hover:bg-red-100'
                        }`}
                      >
                        {s.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {softWarnings.length > 0 && (
              <div className="mt-3 space-y-1 rounded border border-amber-500/60 bg-amber-50 p-2.5 text-[11px] text-amber-950">
                {softWarnings.map((w) => (
                  <p key={w} className="flex items-start gap-1.5">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                    <span>{w} (можна все одно зберегти)</span>
                  </p>
                ))}
              </div>
            )}
          </div>

          {/* Starting / Current Resources */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block font-bold uppercase">Поточне ОЗ</label>
              <input
                type="number"
                value={hpCurrent}
                onChange={(e) => setHpCurrent(Number.parseInt(e.target.value, 10) || 0)}
                className="w-full rounded border border-[#1b1a17]/40 bg-white px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold uppercase">Броня (0–5)</label>
              <input
                type="number"
                min={0}
                max={MAX_ARMOR}
                value={armor}
                onChange={(e) => setArmor(Number.parseInt(e.target.value, 10) || 0)}
                className="w-full rounded border border-[#1b1a17]/40 bg-white px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold uppercase">Досвід (ОД)</label>
              <input
                type="number"
                min={0}
                value={xp}
                onChange={(e) => setXp(Number.parseInt(e.target.value, 10) || 0)}
                className="w-full rounded border border-[#1b1a17]/40 bg-white px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold uppercase">Біти</label>
              <input
                type="number"
                min={0}
                value={bits}
                onChange={(e) => setBits(Number.parseInt(e.target.value, 10) || 0)}
                className="w-full rounded border border-[#1b1a17]/40 bg-white px-2.5 py-1.5"
              />
            </div>
          </div>

          {/* Biography, Biometrics & Signature */}
          <div className="space-y-3">
            <div>
              <label className="mb-1 block font-bold uppercase">Автобіографія</label>
              <textarea
                rows={4}
                value={biography}
                onChange={(e) => setBiography(e.target.value)}
                placeholder="Коротка історія персонажа в колонії Halcyon..."
                className="w-full rounded border border-[#1b1a17]/40 bg-white p-2.5"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-bold uppercase">Біометрія (вік, зріст, вага...)</label>
                <input
                  type="text"
                  value={biometrics}
                  onChange={(e) => setBiometrics(e.target.value)}
                  placeholder="Наприклад: Вік: 28 р."
                  className="w-full rounded border border-[#1b1a17]/40 bg-white px-2.5 py-1.5"
                />
              </div>
              <div className="flex items-end gap-3">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-[#1b1a17]/35 bg-white px-2.5 py-1.5 font-semibold hover:bg-[#f2e8d5]">
                  <Upload className="h-3.5 w-3.5" />
                  Підпис (PNG/JPG)
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, 'signature')}
                    className="hidden"
                  />
                </label>
                <label className="inline-flex items-center gap-1.5 py-1.5">
                  <input
                    type="checkbox"
                    checked={hasFingerprint}
                    onChange={(e) => setHasFingerprint(e.target.checked)}
                  />
                  Відбиток пальця
                </label>
              </div>
            </div>
          </div>

          {error && (
            <div className="rounded border border-red-400 bg-red-50 px-3 py-2 font-bold text-red-900">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1b1a17]/20 pt-4">
            <div>
              {mode === 'edit' && isGm && initialCharacter && onDelete && (
                confirmDelete ? (
                  <button
                    type="button"
                    onClick={async () => {
                      await onDelete(initialCharacter.id);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 rounded bg-red-700 px-3 py-2 font-bold text-white hover:bg-red-800"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Точно видалити анкету?
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1 rounded border border-red-400 px-3 py-2 font-semibold text-red-800 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Видалити анкету
                  </button>
                )
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded border border-[#1b1a17]/35 px-4 py-2 font-semibold hover:bg-black/5"
              >
                Скасувати
              </button>
              <button
                type="submit"
                disabled={saving || uploadingPortrait}
                className="rounded border-2 border-[#1b1a17] bg-[#1e2629] px-5 py-2 font-display text-sm font-bold uppercase tracking-wider text-[#e8a317] transition hover:bg-[#2a363b] disabled:opacity-50"
              >
                {saving
                  ? 'Збереження...'
                  : mode === 'create'
                    ? 'Створити анкету'
                    : 'Зберегти зміни'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
