import { useState } from 'react'
import type { UI } from '../types/ui'
import type { Panel, Stage } from '../types'
import {
  VolumeX,
  Volume2,
  Settings,
  EyeOff,
  BookOpen,
  ChevronRight,
  ChevronDown,
  ChevronsUp,
  Orbit,
  Lock,
  Flower2,
  Swords,
  Landmark,
  ScrollText,
  BookOpenText,
  UsersRound,
  Flame,
  Backpack,
  Wind,
  Infinity,
  Atom,
  MountainSnow,
  History,
  Sparkles,
  Menu,
  X,
  CloudMoon,
  Gem,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { epochs } from '../data'
import { realm, percent, stats, cost, maxLevel, breakthrough, chance } from '../engine/gameLoop'
import { advisor, type AdvisorAction } from '../engine/advisor'
import { fmt } from '../engine/bignum'
import { StageHud } from './StageHud'
const panels: [Panel, string, LucideIcon][] = [
  ['bag', '法宝', Backpack],
  ['skills', '功法', BookOpenText],
  ['alchemy', '丹器', Flame],
  ['sect', '洞府', Landmark],
  ['social', '仙缘', UsersRound],
  ['story', '量劫', ScrollText],
  ['legacy', '轮回', Infinity],
]
const stages: [string, LucideIcon][] = [
  ['修炼道场', Flower2],
  ['洪荒九州', MountainSnow],
  ['虚空斗法', Swords],
  ['大道星河', Orbit],
  ['掌中创世', Atom],
]
const labels: Record<AdvisorAction, string> = {
  breath: '吐纳',
  break: '破境',
  craft: '炼丹',
  equip: '穿戴',
  fish: '垂钓',
  world: '创世',
  story: '量劫',
  law: '悟道',
}

const cn = '一二三四五六七八九十'
export function Hud(u: UI & { mute: boolean; toggleAudio: () => void; hide: () => void }) {
  const { s, go, stage, open, act } = u
  const lv = realm(s),
    st = stats(s),
    per = percent(s),
    ready = per >= 100,
    major = breakthrough(s),
    max = s.level === maxLevel
  const [expand, setExpand] = useState(false)
  const guide = advisor({
    ...s,
    progress: per,
    epoch: lv.epoch,
    chance: chance(s),
    items: s.items.length,
    equipped: s.equip.length,
    laws: s.laws.length,
    worlds: s.worlds.length,
  })
  const navigate = (k: AdvisorAction) => {
    if (k === 'story') open('story')
    else if (k === 'craft') open('alchemy')
    else if (k === 'world') {
      go(4)
      open('worlds')
    } else if (k === 'law') {
      go(3)
      open('stars')
    } else if (k === 'fish') open('bag')
    else act(k)
  }
  const name = ['无名氏', '青芜', '玄尘', '葫芦藤', '太初'][s.origin]
  return (
    <div className="hud">
      <header>
        <button className="profile" onClick={() => open('identity')} title="选择出身 · 天赋与身世">
          <span className="avatar">
            <img src="./avatar.webp" alt="" />
          </span>
          <span className="who">
            <span className="ink">
              {name}
              <ChevronDown size={14} />
            </span>
            <small>{['先天人族', '东海灵草', '截教道童', '先天器灵', '魔神残魂'][s.origin]}</small>
          </span>
        </button>
        <div className="resources">
          {(
            [
              ['灵石', Math.floor(s.stone), Gem, 'bag'],
              ['道韵', Math.floor(s.dao), Orbit, 'stars'],
              ['功德', s.merit, Flower2, 'story'],
              ['战力', st.power, Swords, 'skills'],
            ] as const
          ).map(([label, n, Icon, p]) => (
            <button
              key={label}
              title={label}
              onClick={() => {
                if (p === 'stars') go(3)
                open(p)
              }}
            >
              <Icon />
              <span>{label}</span>
              <b>{fmt(n)}</b>
            </button>
          ))}
        </div>

        <div className="tools">
          <button title="洪荒辞典" onClick={() => open('help')}>
            <BookOpen />
          </button>
          <button title={u.mute ? '开启声音' : '静音'} onClick={u.toggleAudio}>
            {u.mute ? <VolumeX /> : <Volume2 />}
          </button>
          <button title="画质与存档" onClick={() => open('settings')}>
            <Settings />
          </button>
          <button title="隐藏界面" onClick={u.hide}>
            <EyeOff />
          </button>
        </div>
      </header>
      <div className="stage-name">
        <i />
        {stage === 0 ? '第' + cn[lv.epoch - 1] + '纪 · ' + epochs[lv.epoch - 1] : stages[stage][0]}
        <i />
      </div>
      {stage === 0 ? (
        <>
          <section className="realm pane">
            <button className="row heading" onClick={() => open('journey')}>
              <span>
                <Flower2 size={19} />
                修行境界
              </span>
              <ChevronRight size={17} />
            </button>
            <div className="realm-name">
              <strong className={'ink ' + (lv.realm.length > 6 ? 'long' : '')}>
                {lv.epoch === 4 && s.path >= 0 ? ['天道圣人', '功德圣人', '混元大罗'][s.path] : lv.realm}
              </strong>
              <em>{lv.step}</em>
            </div>
            <div className="row progress-label">
              <span>修为</span>
              <span>
                <b>{fmt(s.xp)}</b> / {fmt(cost(s))}
              </span>
            </div>
            <div className="meter" title={'修为 ' + per.toFixed(1) + '%'}>
              <div style={{ width: per + '%' }} />
            </div>
            <div className="row rate">
              <span>
                <i />
                {s.retreat > 0 ? '闭关 ' + Math.ceil(s.retreat) + 's' : '自动修炼中'}
              </span>
              <b>+{fmt(st.rate.mul(s.speed * (s.retreat > 0 ? 4 : 1)))}/秒</b>
            </div>
            <div className="row speed">
              <span>修炼倍速</span>
              {[1, 2, 5].map((n) => (
                <button key={n} className={s.speed === n ? 'active' : ''} onClick={() => act('speed', n)}>
                  {n}×
                </button>
              ))}
            </div>
          </section>
          <section className="journal pane">
            <button className="row heading" onClick={() => open('log')}>
              <span>
                <ScrollText size={18} />
                洪荒纪事
              </span>
              <History size={16} />
            </button>
            <div>
              {s.logs.slice(0, 4).map((l, i) => (
                <p key={i} title={l}>
                  <i /> {l}
                </p>
              ))}
            </div>
          </section>
          <div className="quick">
            <button
              className="wing"
              onClick={() => act('retreat')}
              title="消耗 50 灵石，90 秒内自动修炼速度变为四倍"
            >
              <CloudMoon />
              {s.retreat > 0 ? '入定' : '闭关'}
            </button>
            <button className="breath" onClick={() => act('breath')} title="吐纳天地灵气，立即获得修为">
              <span>
                <Wind />
                <b className="ink">吐纳</b>
              </span>
            </button>
            <button
              className={'wing rise ' + (ready ? 'ready' : '')}
              onClick={() => (max ? go(2) : act('break'))}
              title={'破境把握 ' + chance(s) + '%'}
            >
              <ChevronsUp />
              {max ? '试炼' : major ? (lv.epoch === 3 && lv.r < 3 ? '斩尸' : '渡劫') : '突破'}
            </button>
          </div>
          <button className="advice pane" onClick={() => navigate(guide.action)}>
            <span className="heading">
              <span>
                <Sparkles size={17} />
                造化玉牒
              </span>
              <em>天机参谋</em>
            </span>
            <p>{guide.text}</p>
            <small>
              前往{labels[guide.action]} <ChevronRight size={14} />
            </small>
          </button>
        </>
      ) : (
        <StageHud {...u} />
      )}
      <aside className={'rail ' + (expand ? 'expanded' : '')}>
        <button className="compact" onClick={() => setExpand(!expand)}>
          {expand ? <X /> : <Menu />}
        </button>
        {panels.map(([key, text, Icon]) => (
          <button
            key={key}
            className="rail-key"
            onClick={() => {
              open(key)
              setExpand(false)
            }}
          >
            <i>
              <Icon />
            </i>
            <span>{text}</span>
          </button>
        ))}
      </aside>
      <nav>
        {stages.map(([label, Icon], i) => (
          <button
            className={stage === i ? 'selected' : ''}
            key={label}
            onClick={() => {
              go(i as Stage)
              setExpand(false)
            }}
          >
            <Icon />
            <span>{label}</span>
            {i === 4 && lv.epoch < 7 && <Lock size={12} className="locked" />}
          </button>
        ))}
      </nav>
    </div>
  )
}
