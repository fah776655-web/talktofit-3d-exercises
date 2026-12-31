import { ExercisePlayer } from './player'

const DATA = (import.meta as any).env.BASE_URL + 'data'
// [الاسم العربي، الهدف، أسماء محتملة في الملف]
type Ex = [string, string, ...string[]]
const days: [string, Ex[]][] = [
  ['أرجل', [['سكوات جوبلت', '3×10', 'Dumbbell Goblet Squat'], ['رفعة رومانية', '3×10', 'Dumbbell Romanian Deadlift'], ['ضغط أرجل', '2×12', 'Leg Press'], ['بلانك', '3×30ث', 'Plank']]],
  ['دفع', [['ضغط صدر دمبل', '3×10', 'Dumbbell Bench Press'], ['ضغط كتف', '3×10', 'Dumbbell Shoulder Press', 'Seated Dumbbell Shoulder Press'], ['ضغط بنش مرتفع', '2×10', 'Incline Dumbbell Bench Press', 'Dumbbell Incline Bench Press'], ['تمديد تراي كيبل', '2×12', 'Cable Triceps Pushdown', 'Triceps Pushdown']]],
  ['كارديو وبطن', [['مشي مائل', '25 دقيقة', 'Incline Treadmill Walk'], ['ديد بق', '3×10', 'Dead Bug'], ['جسر الأرداف', '3×12', 'Glute Bridge']]],
  ['سحب', [['سحب علوي', '3×10', 'Lat Pulldown'], ['تجديف جالس', '3×10', 'Seated Cable Row'], ['فيس بول', '2×15', 'Face Pull', 'Cable Face Pull'], ['باي دمبل', '2×12', 'Dumbbell Curl', 'Dumbbell Biceps Curl']]],
  ['جسم كامل', [['سكوات دمبل', '3×10', 'Dumbbell Squat'], ['ضغط صدر جهاز', '3×10', 'Machine Chest Press', 'Chest Press Machine'], ['تجديف دمبل', '3×10', 'Dumbbell Row', 'One Arm Dumbbell Row'], ['طعنات', '2×10 لكل رجل', 'Dumbbell Lunge', 'Dumbbell Reverse Lunge']]],
]
type Item = { id: string; name: string; muscles: { share: number }[] }
type Log = { date: string; sets: string[][] }

const norm = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, ' ').trim()
function find(all: Item[], names: string[]) {
  for (const n of names) {
    const hit = all.find(x => norm(x.name) === norm(n))
    if (hit) return hit
  }
  const words = norm(names[0]).split(' ')
  return all.filter(x => words.every(w => norm(x.name).split(' ').includes(w)))
    .sort((a, b) => a.name.length - b.name.length)[0]
}
function read(key: string): Log[] {
  try { return JSON.parse(localStorage.getItem(key) || '[]') } catch { return [] }
}

const nav = document.getElementById('nav')!
const list = document.getElementById('list')!
const canvas = document.createElement('canvas')
let player: ExercisePlayer | undefined
let catalog: Item[] = []

function show(d: number) {
  canvas.remove()
  nav.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === d))
  list.innerHTML = `<h3>اليوم ${d + 1}: ${days[d][0]}</h3>`
  for (const [ar, target, ...names] of days[d][1]) {
    const item = find(catalog, names)
    const key = 'log:' + names[0]
    const logs = read(key)
    const last = logs[logs.length - 1]
    const count = target.includes('×') ? Number(target[0]) : 1
    const card = document.createElement('div')
    card.className = 'card'
    card.innerHTML = `<b>${ar}</b> — ${target}<br><small dir="ltr">${item ? item.name : ''}</small>
      <div><button class="see" ${item ? '' : 'disabled'}>${item ? 'شوف الحركة' : 'الحركة غير متوفرة'}</button></div><div class="stage"></div>
      <small>${last ? 'آخر مرة ' + last.date + ': ' + last.sets.map(s => (s[0] || '-') + ' كجم × ' + (s[1] || '-')).join('، ') : ''}</small>`
    for (let i = 0; i < count; i++) card.insertAdjacentHTML('beforeend',
      `<div class="row set"><input inputmode="decimal" placeholder="الوزن كجم"><input inputmode="numeric" placeholder="${target.includes('×') ? 'التكرارات' : 'الدقائق'}"></div>`)
    const save = document.createElement('button')
    save.textContent = 'حفظ'
    save.onclick = () => {
      const sets = [...card.querySelectorAll('.set')].map(r => [...r.querySelectorAll('input')].map(x => x.value.replace(/[<>&]/g, '')))
      if (!sets.some(s => s[0] || s[1])) return
      try {
        localStorage.setItem(key, JSON.stringify([...read(key), { date: new Date().toLocaleDateString('en-GB'), sets }]))
        save.textContent = 'انحفظ ✓'
      } catch { save.textContent = 'ما انحفظ' }
    }
    card.append(save)
    card.querySelector<HTMLButtonElement>('.see')!.onclick = async () => {
      if (!item) return
      card.querySelector('.stage')!.append(canvas)
      try {
        player ??= new ExercisePlayer(canvas, { data: DATA })
        await player.load(item.id, 'male', item.muscles.map(m => m.share))
      } catch { canvas.remove(); alert('تعذر تحميل الحركة') }
    }
    list.append(card)
  }
}
days.forEach((_, i) => {
  const b = document.createElement('button')
  b.textContent = 'يوم ' + (i + 1)
  b.onclick = () => show(i)
  nav.append(b)
})
show(0)
fetch(DATA + '/catalog.json').then(r => r.json()).then(c => { catalog = c; show(0) })
  .catch(() => list.prepend('تعذر تحميل قائمة التمارين'))
