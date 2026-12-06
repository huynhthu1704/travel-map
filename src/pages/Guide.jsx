import { Fragment, useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n';
import GearPromo from '../components/GearPromo';
import { useApp } from '../AppContext';
import { countryName, flagOf } from '../lib/countries';
import { hrefCountry } from '../lib/route';
import { AppLink, Modal } from '../components/ui';
import { GUIDE_SPOTS } from '../data/guideSpots';
import { searchNominatim } from '../lib/geo';
import AdSlot from '../components/AdSlot';
import { GUIDES, GUIDE_BY_CC, SECTIONS, GUIDES_CHECKED, applyGuideOverride } from '../data/guides';
import { GUIDE_PHRASES } from '../data/guidePhrases';
import { GUIDE_FOODS } from '../data/guideFoods';
import { GUIDE_EMERGENCY, VN_CITIZEN_HOTLINE } from '../data/guideEmergency';
import { useWikiThumb } from '../lib/placeImage';
import GuideCostCalc from '../components/GuideCostCalc';
import { LINK_CATS } from '../data/guideLinkCats';
import { useI18n as useI18nSpeak } from '../i18n';
import { guidePoints, GUIDE_CHECK_SECTIONS, guideItemKey, guideItemText, guidePlainText, addGuideSuggestion, hasGuideItem } from '../lib/checklist';
import { canEditTrip } from '../lib/tripAccess';
import '../styles/pages/guide.css';

/** Đọc to bằng giọng bản địa (Web Speech API của trình duyệt) */
function speakText(text, lang) {
  const synth = typeof window !== 'undefined' && window.speechSynthesis;
  if (!synth) return 'unsupported';
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  const base = lang.split('-')[0];
  const voices = synth.getVoices();
  const v = voices.find((x) => x.lang === lang || x.lang.replace('_', '-') === lang) || voices.find((x) => x.lang.toLowerCase().startsWith(base));
  if (voices.length && !v) return 'novoice'; // không có giọng → mở Google Dịch thay vì đọc sai giọng
  if (v) u.voice = v;
  u.rate = 0.85;
  synth.speak(u);
  return 'ok';
}
const gtUrl = (text, lang, target) => {
  const base = lang.split('-')[0];
  const sl = base === 'fil' ? 'tl' : lang === 'zh-TW' ? 'zh-TW' : base;
  return `https://translate.google.com/?sl=${sl}&tl=${target}&text=${encodeURIComponent(text)}&op=translate`;
};
function SpeakButton({ text, lang }) {
  const { t } = useI18nSpeak();
  const [msg, setMsg] = useState('');
  return (
    <>
      <button
        type="button"
        className="say__btn"
        title={t('guide.listen')}
        aria-label={`${t('guide.listen')}: ${text}`}
        onClick={() => {
          const r = speakText(text, lang);
          if (r === 'ok') return setMsg('');
          // Máy không có giọng đọc ngôn ngữ này → mở Google Dịch ở tab mới (bấm loa ở đó để nghe)
          window.open(gtUrl(text, lang, t('guide.gtTarget')), '_blank', 'noopener');
          setMsg(t('guide.gtOpened'));
          setTimeout(() => setMsg(''), 8000);
        }}
      >
        🔊
      </button>
      {msg && (
        <small className="say__msg">
          {msg}{' '}
          <a href={gtUrl(text, lang, t('guide.gtTarget'))} target="_blank" rel="noopener noreferrer">
            {t('guide.gtListen')} ↗
          </a>
        </small>
      )}
    </>
  );
}

/** Món phải thử: lưới ảnh; có thể lọc theo thành phố / vùng */
function FoodSection({ cc, byCity }) {
  const { t, lang } = useI18nSpeak();
  const foods = GUIDE_FOODS[cc] || [];
  const cities = [...new Map(foods.filter((x) => x.city).map((x) => [x.city.en, x.city])).values()];
  const hasNational = foods.some((x) => !x.city);
  const [city, setCity] = useState('');
  const shown = !byCity || !city ? foods : foods.filter((x) => (city === '*' ? !x.city : x.city?.en === city));
  return (
    <>
      {byCity && cities.length > 1 && (
        <div className="chips chips--wrap food-cities">
          <button type="button" className={`chip ${!city ? 'chip--on' : ''}`} onClick={() => setCity('')}>
            {t('common.all')} ({foods.length})
          </button>
          {cities.map((c) => (
            <button key={c.en} type="button" className={`chip ${city === c.en ? 'chip--on' : ''}`} onClick={() => setCity(c.en)}>
              📍 {c[lang] || c.vi} ({foods.filter((x) => x.city?.en === c.en).length})
            </button>
          ))}
          {hasNational && (
            <button type="button" className={`chip ${city === '*' ? 'chip--on' : ''}`} onClick={() => setCity('*')}>
              🌏 {t('guide.foodNational')}
            </button>
          )}
        </div>
      )}
      <div className="food-grid">
        {shown.map((f) => (
          <FoodCard key={f.n} food={f} showCity={byCity && !city} />
        ))}
      </div>
      <p className="tiny muted">{t('guide.foodCredit')}</p>
    </>
  );
}

/** Món ăn: ảnh minh hoạ từ Wikipedia */
function FoodCard({ food, showCity }) {
  const { lang } = useI18nSpeak();
  const { src, loading } = useWikiThumb(food.wiki);
  return (
    <a className="food-card" href={`https://en.wikipedia.org/wiki/${encodeURIComponent(food.wiki.replace(/ /g, '_'))}`} target="_blank" rel="noopener noreferrer">
      <span className={`food-card__img ${loading ? 'is-loading' : ''}`}>{src ? <img src={src} alt={food.n} loading="lazy" /> : !loading && <span aria-hidden>🍜</span>}</span>
      <b>{(lang === 'vi' && food.vi) || food.n}</b>
      {showCity && food.city && <small className="food-card__city">📍 {food.city[lang] || food.city.vi}</small>}
    </a>
  );
}

/** Hiển thị **đậm**, *nghiêng* và [link](url) trong nội dung cẩm nang */
function Rich({ text, speak }) {
  const parts = [];
  const re = /\*\*(.+?)\*\*|\*(.+?)\*|\[(.+?)\]\((https?:\/\/[^)\s]+)\)/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    if (m[1]) parts.push(<b key={m.index}>{m[1]}</b>);
    else if (m[2]) {
      const native = speak?.say?.[m[2].toLowerCase()];
      parts.push(
        native ? (
          <span key={m.index} className="say">
            <em>{m[2]}</em>
            <SpeakButton text={native} lang={speak.lang} />
          </span>
        ) : (
          <em key={m.index}>{m[2]}</em>
        ),
      );
    }
    else parts.push(
      <a key={m.index} href={m[4]} target="_blank" rel="noopener noreferrer">
        {m[3]}
      </a>,
    );
    last = re.lastIndex;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts.map((p, i) => (typeof p === 'string' ? <Fragment key={i}>{p}</Fragment> : p))}</>;
}

/** Tách đoạn dài thành các ý ngắn để dễ đọc: theo câu, theo dấu "·", và theo từng địa điểm "A (…), B (…)" */
const toPoints = guidePoints;

/** #/guide và #/guide/<cc> — Cẩm nang du lịch châu Á */
export default function GuidePage() {
  const { guideCc, setGuideCc, guideOverrides } = useApp();
  // Nội dung gốc + phần đội vận hành đã sửa (Quản trị → Cẩm nang)
  const g = guideCc && GUIDE_BY_CC[guideCc] && applyGuideOverride(GUIDE_BY_CC[guideCc], guideOverrides?.[guideCc]);
  return g ? <CountryGuide g={g} onBack={() => setGuideCc(null)} /> : <GuideList onOpen={(cc) => (window.scrollTo?.(0, 0), setGuideCc(cc))} />;
}

function GuideList({ onOpen }) {
  const { t, lang } = useI18n();
  const { guideOverrides, can } = useApp();
  return (
    <div className="page guide">
      <header className="guide__head">
        <p className="eyebrow">📖 {t('guide.eyebrow')}</p>
        <h1 className="h1">{t('guide.title')}</h1>
        <p className="muted">{t('guide.lead')}</p>
      </header>
      {can('gear') && <GearPromo />}
      <div className="guide-grid">
        {GUIDES.map((g0) => applyGuideOverride(g0, guideOverrides?.[g0.cc])).map((g) => (
          <a key={g.cc} href={`#/guide/${g.cc}`} className="guide-card card" onClick={(e) => (e.preventDefault(), onOpen(g.cc))}>
            <span className="guide-card__flag">{flagOf(g.cc)}</span>
            <span className="guide-card__main">
              <b>{countryName(g.cc)}</b>
              <span className="guide-card__tag">{g.visaTag[lang] || g.visaTag.vi}</span>
              <small>{g.lead[lang] || g.lead.vi}</small>
            </span>
          </a>
        ))}
      </div>
      <p className="tiny muted guide__note">{t('guide.checked', { date: GUIDES_CHECKED })}</p>
      <AdSlot placement="guide-bottom" size="banner" />
    </div>
  );
}

function CountryGuide({ g, onBack }) {
  const { t, lang } = useI18n();
  const { openCountry, openTips, can } = useApp();
  const L = (x) => (x ? x[lang] || x.vi : '');
  return (
    <div className="page guide">
      <a href="#/guide" className="back" onClick={(e) => (e.preventDefault(), onBack())}>
        ← {t('guide.all')}
      </a>
      <header className="guide-hero card">
        <span className="guide-hero__flag">{flagOf(g.cc)}</span>
        <div className="guide-hero__main">
          <h1 className="h1">{countryName(g.cc)}</h1>
          <span className="guide-card__tag">{L(g.visaTag)}</span>
          <p>{L(g.lead)}</p>
          <div className="row wrap">
            <AppLink className="btn btn--sm btn--soft" href={hrefCountry(g.cc)} onClick={() => openCountry(g.cc)}>
              🗺️ {t('guide.onMap')}
            </AppLink>
            {can('tips') && (
              <a className="btn btn--sm btn--primary" href={`#/tips/${g.cc}`} onClick={(e) => (e.preventDefault(), openTips(g.cc))}>
                🧭 {t('guide.tips')}
              </a>
            )}
          </div>
        </div>
      </header>
      <nav className="guide-toc chips chips--scroll">
        {SECTIONS.map((s) => (
          <a key={s.key} className="chip" href={`#g-${s.key}`} onClick={(e) => (e.preventDefault(), document.getElementById(`g-${s.key}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }))}>
            {s.icon} {s[lang] || s.vi}
          </a>
        ))}
      </nav>
      <div className="guide-sections">
        {SECTIONS.map((s, i) => (
          <Fragment key={s.key}>
            <section id={`g-${s.key}`} className="guide-sec card">
              <h2 className="h3">
                <span>{s.icon}</span> {s[lang] || s.vi}
              </h2>
              {s.key === 'emergency' && <EmergencyList cc={g.cc} />}
              {(() => {
                const pts = toPoints(s.key, L(g[s.key]));
                if (can('guideChecklist') && GUIDE_CHECK_SECTIONS.includes(s.key)) return <GuideCheckRows cc={g.cc} section={s.key} points={pts} />;
                return pts.length > 1 ? (
                  <ul className="guide-points">
                    {pts.map((x, k) => (
                      <li key={k}>
                        <Rich text={x} speak={s.key === 'phrases' ? GUIDE_PHRASES[g.cc] : null} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>
                    <Rich text={pts[0] || ''} speak={s.key === 'phrases' ? GUIDE_PHRASES[g.cc] : null} />
                  </p>
                );
              })()}
              {s.key === 'visa' && g.entryForms?.length > 0 && (
                <div className="guide-forms">
                  {g.entryForms.map((f) => (
                    <a key={f.url} className="btn btn--primary btn--block" href={f.url} target="_blank" rel="noopener noreferrer">
                      📝 {L(f.name)} ↗
                    </a>
                  ))}
                  <small className="muted">{t('guide.formFree')}</small>
                </div>
              )}
              {s.key === 'food' && GUIDE_FOODS[g.cc] && <FoodSection cc={g.cc} byCity={can('guideFoodCities')} />}
              {s.key === 'phrases' && GUIDE_PHRASES[g.cc] && <p className="tiny muted">{t('guide.listenHint')}</p>}
              {s.key === 'places' && can('guideToTrip') && GUIDE_SPOTS[g.cc] && <GuideSpots cc={g.cc} />}
              {s.key === 'places' && (
                <AppLink className="btn btn--soft btn--block guide-allmap" href={hrefCountry(g.cc)} onClick={() => openCountry(g.cc, 'famous')}>
                  🗺️ {t('guide.allOnMap', { country: countryName(g.cc) })} →
                </AppLink>
              )}
            </section>
            {s.key === 'money' && can('guideCosts') && <GuideCostCalc cc={g.cc} />}
            {s.key === 'emergency' && can('guideLinks') && <GuideLinks cc={g.cc} />}
          </Fragment>
        ))}
      </div>
      <p className="tiny muted guide__note">{t('guide.checked', { date: GUIDES_CHECKED })}</p>
      <AdSlot placement={`guide-${g.cc}`} size="banner" />
    </div>
  );
}

/** Các địa điểm trong "Nơi nên đi" — bấm để thêm vào kế hoạch một chuyến đi của mình */
function GuideSpots({ cc }) {
  const { t, lang } = useI18n();
  const { requireLogin } = useApp();
  const [spot, setSpot] = useState(null);
  return (
    <div className="guide-spots">
      <p className="small muted">➕ {t('guide.addHint')}</p>
      <div className="chips">
        {GUIDE_SPOTS[cc].map((x) => (
          <button key={x.n} type="button" className="chip guide-spot" onClick={() => requireLogin(() => setSpot(x), t('guide.addLogin'))}>
            {(lang === 'vi' && x.vi) || x.n} <b>+</b>
          </button>
        ))}
      </div>
      {spot && <AddSpotModal cc={cc} spot={spot} onClose={() => setSpot(null)} />}
    </div>
  );
}

function AddSpotModal({ cc, spot, onClose }) {
  const { t, lang } = useI18n();
  const { user, trips, api, notify } = useApp();
  const [busy, setBusy] = useState('');
  const label = (lang === 'vi' && spot.vi) || spot.n;
  const mine = (trips || []).filter((tr) => !tr.memberIds || tr.memberIds.includes(user?.uid));
  const add = async (tr) => {
    setBusy(tr.id);
    try {
      const [hit] = await searchNominatim(spot.q, undefined, lang, { countrycodes: cc, limit: 1 });
      if (!hit) throw new Error('nf');
      const place = { ...hit, id: `guide-${cc}-${spot.n.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, name: label, country: cc };
      const plan = await new Promise((res) => {
        let off = null;
        off = api.watchPlan(tr.id, (items) => {
          res(items || []);
          setTimeout(() => off && off(), 0);
        });
      });
      if (plan.some((it) => it.place?.id === place.id || (it.place?.name === label && it.place?.country === cc))) {
        notify(t('guide.already', { name: label, trip: tr.name }));
      } else {
        await api.addPlanItem(user, tr.id, { place, order: Date.now() });
        notify(t('guide.added', { name: label, trip: tr.name }));
      }
      onClose();
    } catch (e) {
      notify(e?.message === 'nf' ? t('guide.notFound') : t('admin.error', { msg: e?.message || '' }), 'error');
      setBusy('');
    }
  };
  return (
    <Modal onClose={onClose} title={t('guide.addTitle', { name: label })}>
      <div className="stack">
        {mine.length ? (
          <>
            <p className="small muted">{t('guide.pickTrip')}</p>
            {mine.map((tr) => (
              <button key={tr.id} type="button" className="btn btn--soft guide-trip" disabled={!!busy} onClick={() => add(tr)}>
                <span>{tr.emoji || '🧳'}</span> <b>{tr.name}</b>
                {busy === tr.id && <span className="muted"> …</span>}
              </button>
            ))}
          </>
        ) : (
          <p>{t('guide.noTrips')}</p>
        )}
        {/* Mở màn hình tạo chuyến đi ở tab mới — quay lại tab này, chuyến mới sẽ hiện trong danh sách */}
        <a className={`btn ${mine.length ? 'btn--ghost' : 'btn--primary'} guide-newtrip`} href="#/trips?new=1" target="_blank" rel="noopener">
          ＋ {t('guide.createTrip')} ↗
        </a>
        <small className="muted">{t('guide.newTabHint')}</small>
      </div>
    </Modal>
  );
}

/**
 * REQ-064…REQ-067, REQ-070: each suggestion of a practical section with its own "+ Checklist" button.
 * One editable trip → added straight away; more → the trip sheet; none → the sheet's "create a trip" state.
 */
function GuideCheckRows({ cc, section, points }) {
  const { t } = useI18n();
  const { user, trips, requireLogin } = useApp();
  const [added, setAdded] = useState({}); // key → true once added (or found already there) this visit
  const [sheet, setSheet] = useState(null); // { key, text }
  const saving = useRef(false); // a second tap while saving does nothing (no double add)
  const add = useGuideAdd();
  const editable = (trips || []).filter((tr) => canEditTrip(tr, user?.uid));
  const tap = (key, text) =>
    requireLogin(async () => {
      if (editable.length === 1) {
        if (saving.current) return;
        saving.current = true;
        try {
          if (await add(editable[0], key, text)) setAdded((a) => ({ ...a, [key]: true }));
        } finally {
          saving.current = false;
        }
      } else setSheet({ key, text });
    }, t('guide.check.login'));
  return (
    <>
      <ul className="guide-checks">
        {points.map((p, i) => {
          const key = guideItemKey(cc, section, i);
          const text = guideItemText(p);
          const full = guidePlainText(p);
          return (
            <li key={key} className="guide-check">
              <span className="grow">
                <Rich text={p} />
              </span>
              <button
                type="button"
                className={`btn btn--sm ${added[key] ? 'btn--done' : 'btn--soft'}`}
                aria-label={t(added[key] ? 'guide.check.addedFor' : 'guide.check.addFor', { text: full })}
                onClick={() => tap(key, text)}
              >
                {added[key] ? `✓ ${t('guide.check.added')}` : `＋ ${t('guide.check.btn')}`}
              </button>
            </li>
          );
        })}
      </ul>
      {sheet && (
        <GuideCheckSheet
          suggestion={sheet}
          trips={editable}
          add={add}
          onDone={(ok) => (ok && setAdded((a) => ({ ...a, [sheet.key]: true })), setSheet(null))}
        />
      )}
    </>
  );
}

/** Adds one suggestion to one trip; true when it is on the checklist afterwards (added now or already there) */
function useGuideAdd() {
  const { t } = useI18n();
  const { user, api, notify } = useApp();
  return async (trip, key, text) => {
    try {
      const result = await addGuideSuggestion(api, user, trip.id, {
        key,
        text,
        id: Math.random().toString(36).slice(2, 10),
        listTitle: t('guide.check.listTitle'),
        online: typeof navigator === 'undefined' || navigator.onLine !== false,
      });
      notify(t(result === 'duplicate' ? 'guide.check.already' : 'guide.check.done', { trip: trip.name }));
      return true;
    } catch {
      // Nothing was saved: say so and what to do; the button stays "+ Checklist", so tapping it again retries
      notify(t('guide.check.error'), 'error');
      return false;
    }
  };
}

/** REQ-065, REQ-066: pick the trip; trips that already have the suggestion are shown but cannot be picked */
function GuideCheckSheet({ suggestion, trips, add, onDone }) {
  const { t } = useI18n();
  const { api, user } = useApp();
  const [has, setHas] = useState({}); // tripId → already on its checklist
  const [busy, setBusy] = useState('');
  useEffect(() => {
    let live = true;
    trips.forEach((tr) =>
      api
        .getChecklists(tr.id, user?.uid)
        .then((ls) => live && setHas((h) => ({ ...h, [tr.id]: hasGuideItem(ls, suggestion.key) })))
        .catch(() => {}),
    );
    return () => {
      live = false;
    };
  }, [trips, api, user?.uid, suggestion.key]);
  const pick = async (tr) => {
    setBusy(tr.id);
    const ok = await add(tr, suggestion.key, suggestion.text);
    setBusy('');
    if (ok) onDone(true);
  };
  return (
    <Modal onClose={() => onDone(false)} title={t(trips.length ? 'guide.check.pick' : 'guide.check.noTrip')}>
      <div className="stack">
        {trips.length ? (
          <>
            <p className="small muted">“{suggestion.text}”</p>
            {trips.map((tr) => (
              <button key={tr.id} type="button" className="btn btn--soft guide-trip" disabled={!!busy || has[tr.id]} onClick={() => pick(tr)}>
                <span>{tr.emoji || '🧳'}</span> <b>{tr.name}</b>
                {has[tr.id] && <small className="muted"> · {t('guide.check.onList')}</small>}
                {busy === tr.id && <span className="muted"> …</span>}
              </button>
            ))}
            <small className="muted">{t('guide.check.onlyEditable')}</small>
          </>
        ) : (
          <>
            <p>{t('guide.check.noTripHint')}</p>
            <a className="btn btn--primary guide-newtrip" href="#/trips?new=1" target="_blank" rel="noopener">
              ＋ {t('guide.createTrip')} ↗
            </a>
          </>
        )}
        <button type="button" className="btn btn--ghost" onClick={() => onDone(false)}>
          {t('pick.cancel')}
        </button>
      </div>
    </Modal>
  );
}

const EM_ICON = { police: '👮', ambulance: '🚑', fire: '🚒', all: '🆘', tourist: '🧳', rescue: '⛑️' };
/** Số khẩn cấp: bấm để mở trình gọi điện của điện thoại */
function EmergencyList({ cc }) {
  const { t, lang } = useI18n();
  const list = GUIDE_EMERGENCY[cc] || [];
  return (
    <div className="em-list">
      {list.map((e) => (
        <a key={e.k + e.num} className="em-item" href={`tel:${e.num}`}>
          <span className="em-item__icon">{EM_ICON[e.k]}</span>
          <span className="em-item__main">
            <b>{t('em.' + e.k)}</b>
            {e.note && <small className="muted">{e.note[lang] || e.note.vi}</small>}
          </span>
          <span className="em-item__num">📞 {e.show}</span>
        </a>
      ))}
      {cc !== 'VN' && (
        <a className="em-item em-item--vn" href={`tel:${VN_CITIZEN_HOTLINE}`}>
          <span className="em-item__icon">🇻🇳</span>
          <span className="em-item__main">
            <b>{t('em.vnHotline')}</b>
            <small className="muted">{t('em.vnHotlineNote')}</small>
          </span>
          <span className="em-item__num">📞 +84 981 84 84 84</span>
        </a>
      )}
      <p className="tiny muted">{t('em.tapHint')}</p>
    </div>
  );
}

/** Link Google Maps hữu ích do đội vận hành quản lý (đổi tiền, đại sứ quán…) */
function GuideLinks({ cc }) {
  const { t, lang } = useI18n();
  const { guideLinks } = useApp();
  const list = (guideLinks || []).filter((x) => x.cc === cc).sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || (a.createdAt || 0) - (b.createdAt || 0));
  if (!list.length) return null;
  const L = (x) => (x ? x[lang] || x.vi || x.en || '' : '');
  return (
    <section id="g-links" className="guide-sec guide-sec--wide card">
      <h2 className="h3">
        <span>📌</span> {t('gl.title')}
      </h2>
      <div className="gl-groups">
        {LINK_CATS.filter((c) => list.some((x) => x.cat === c.key)).map((c) => (
          <div key={c.key} className="gl-group">
            <b className="small">
              {c.icon} {c[lang] || c.vi}
            </b>
            {list
              .filter((x) => x.cat === c.key)
              .map((x) => (
                <a key={x.id} className="gl-item" href={x.url} target="_blank" rel="noopener noreferrer">
                  <span className="gl-item__main">
                    <b>{L(x.title)}</b>
                    <small className="muted">
                      {x.city ? `📍 ${x.city}` : ''}
                      {x.city && L(x.note) ? ' · ' : ''}
                      {L(x.note)}
                    </small>
                  </span>
                  <span className="gl-item__go">🗺️ ↗</span>
                </a>
              ))}
          </div>
        ))}
      </div>
      <p className="tiny muted">{t('gl.hint')}</p>
    </section>
  );
}
