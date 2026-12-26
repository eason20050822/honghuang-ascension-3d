import { useState } from 'react'
import { chapters, kalpas, origins } from '../data'
import { percent } from '../engine/gameLoop'
import type { UI } from '../types/ui'

const leaves = 26
const volumes = '一二三四五六七八'
const endings = [
  ['南坡鹿鸣', '新月升起，幼鹿在南坡试着唤了一声。隔河的山谷里，传来母鹿长长的应答。'],
  ['无声渡', '渡口的孩子学会了踏水无痕。多年后，北荒巨兽伏在岸边，浑然不觉背上走过一支迎亲队伍。'],
  ['百兽各归', '第一场春雨抹去了兽皇的印记。林间万声齐起，你听了一夜，竟无两声相同。'],
  ['王座下的船歌', '旧王座的横梁架成了码头。桨声一起，船夫唱起当年兽皇明令禁唱的故乡小调。'],
  ['三族共渡', '春汛又至，龙子潜水探礁，凤女临风掌帆，小麒麟在岸上挨家喊人上船。'],
  ['兵甲犁春', '长津最后一炉兵铁打成了犁。翻开头一道新土时，一片龙鳞轻轻托起了麦苗。'],
  ['双冢稻香', '秋收那天，村人把两捧新米供在无字碑前。夜风过处，两座空冢间传出落子声。'],
  ['井中照魔', '井底的倒影总比你慢半拍。你向它拱手作别，这一回，它先笑了。'],
  ['白鹿衔经', '白鹿卧在山门外反刍，吐出三粒草籽。后来山中弟子听风过草，竟也听全了三讲。'],
  ['星河留索', '紫霄宫隐去千年，星间的长索忽然一紧。你伸手一拉，接住了当年走失的最后一位听客。'],
  ['桃花同祭', '巫家的孩子提着酒，妖家的孩子捧着花。两人在碑下互认了乳名，约好来年再会。'],
  ['钟声入土', '老农说地底藏着一口钟。每年惊蛰，他把耳朵贴在田埂上，听罢一响才肯下种。'],
  ['人间第一雨', '新封的雷神翻开祈雨簿，头一页只有一枚沾泥的小手印。他循着掌纹，把雨送到那畦豆田。'],
  ['榜外余灯', '神位已满，渭水边还有几盏魂灯。你陪它们坐到天明，等来提着旧衣寻人的乡亲。'],
  ['星图纪元', '守更人敲响破锣，一颗星便亮了。待他敲完第一更，新天已有一条指向故乡的河。'],
  ['明天开门', '孩子把“明天”二字写在第一扇门上。次日清晨，门外站着他在旧天地里走失的小狗。'],
  ['万仙归山', '碧游宫门前，四个小师弟争着接过你的扫帚。通天倚门数了数，转身吩咐灶房再添一万双筷子。'],
] as const

function Ending({ id }: { id: number }) {
  const [title, text] = endings[id]
  return (
    <div>
      <h4>
        <span className="gold">
          {id === 16 ? '截教秘卷' : chapters[Math.floor(id / 2)]} · {title}
        </span>
      </h4>
      <p>{text}</p>
    </div>
  )
}

function RecordEntry({ index, side }: { index: number; side: number }) {
  const event = kalpas[index]
  return (
    <div className="card">
      <div className="row">
        <h4>
          第 {(index % leaves) + 1} 回 · {event[0]}
        </h4>
        <span className="mint">{side ? '乙 · ' + event[5] : '甲 · ' + event[2]}</span>
      </div>
      <p>{side ? event[6] : event[3]}</p>
      <details>
        <summary>回看缘起</summary>
        <p className="muted">{event[1]}</p>
      </details>
    </div>
  )
}

export function Story({ s, act, open }: UI) {
  const [tab, setTab] = useState(0)
  const [history, setHistory] = useState(0)
  const chapter = Math.min(chapters.length - 1, Math.floor(s.story / leaves))
  const offset = chapter * leaves
  const done = s.story - offset
  const event = kalpas[s.story]
  const previous = kalpas[s.story - 1]
  const branch = s.choices[s.story - 1]
  const finished = s.story > 0 && s.story % leaves === 0
  const secondCount = s.choices.slice(offset).filter(Boolean).length
  const lastEnding = finished
    ? (s.story / leaves - 1) * 2 + Number(s.choices.slice(-leaves).filter(Boolean).length >= 13)
    : -1
  const secret = s.endings.includes(16)
  const warn = chapter === 6 && s.origin === 2 && s.tales < 8 && !secret
  const rewards = [
    '灵石 +160',
    '道韵 +30',
    s.origin === 0 ? '功德 +120' : '功德 +50',
    percent(s) >= 100 ? '修为已满' : '修为 +50%（至多圆满）',
    '随机灵宝 ×1',
    '护劫丹 +2',
  ]

  return (
    <div className="stack">
      <div className="tabs">
        {['天书', '本世足迹', '结局图鉴'].map((title, i) => (
          <button
            key={title}
            aria-pressed={tab === i}
            className={tab === i ? 'active' : ''}
            onClick={() => {
              if (i === 1) setHistory(Math.max(0, Math.floor((s.story - 1) / leaves)))
              setTab(i)
            }}
          >
            {title}
          </button>
        ))}
      </div>

      {tab === 0 && (
        <>
          {finished && (
            <div className="card stack">
              <div className="row">
                <span className="pill">卷{volumes[s.story / leaves - 1]}结局入册</span>
                <span className="mint">道果 +1 · 功德 +80</span>
              </div>
              <Ending id={lastEnding} />
              {s.story === 7 * leaves && s.origin === 2 && s.tales >= 8 && secret && (
                <>
                  <Ending id={16} />
                  <span className="mint">截教气运 +50</span>
                </>
              )}
            </div>
          )}
          <div>
            <div className="row">
              <h3>
                卷{volumes[chapter]} · {chapters[chapter]}
              </h3>
              <span className="muted">
                已历 {done} / {leaves} 回
              </span>
            </div>
            <div aria-hidden="true" style={{ display: 'flex', gap: 3, marginTop: 8 }}>
              {Array.from({ length: leaves }, (_, i) => (
                <span
                  key={i}
                  style={{
                    flex: 1,
                    height: 4,
                    borderRadius: 1,
                    background: i >= done ? '#92b9bf38' : s.choices[offset + i] ? 'var(--mint)' : 'var(--gold)',
                  }}
                />
              ))}
            </div>
          </div>
          {warn && (
            <div className="card">
              <p className="gold">封神前尚有同门未归。请在第 26 回作出选择前，将身世读至第 8 章。</p>
              <button onClick={() => open('identity')}>续写身世 · {s.tales} / 8</button>
            </div>
          )}
          {event ? (
            <div className="card stack">
              <div className="row">
                <h4>
                  第 {done + 1} 回 · {event[0]}
                </h4>
                <span className="muted">
                  甲 {done - secondCount} · 乙 {secondCount}
                </span>
              </div>
              <p>{event[1]}</p>
              <div className="grid2">
                {([0, 1] as const).map((i) => (
                  <button className="card stack" key={i} onClick={() => act('plot', i)}>
                    <span>
                      <span className={i ? 'mint' : 'gold'}>{i ? '乙' : '甲'} · </span>
                      {i ? event[5] : event[2]}
                    </span>
                    <small className="muted">{rewards[i ? event[7] : event[4]]}</small>
                  </button>
                ))}
              </div>
              {done === leaves - 1 && <p className="gold">此回定局，另得 1 枚道果、80 功德。</p>}
            </div>
          ) : (
            <div className="row">
              <h3>八卷已尽 · {s.story} 回</h3>
              <button onClick={() => open('legacy')}>前往轮回</button>
            </div>
          )}
          <div aria-live="polite">
            {previous ? (
              <>
                <span className="mint">上回 · {branch ? previous[5] : previous[2]}</span>
                <p className="muted">{branch ? previous[6] : previous[3]}</p>
              </>
            ) : (
              <p className="muted">每回择一，落笔无悔。本卷若有 13 回或更多选乙，便入乙局，否则入甲局。</p>
            )}
          </div>
        </>
      )}

      {tab === 1 &&
        (s.story === 0 ? (
          <p className="muted">此生尚未落笔。回到天书，作出第一次选择。</p>
        ) : (
          <>
            <select aria-label="回看篇章" value={history} onChange={(e) => setHistory(Number(e.target.value))}>
              {chapters.slice(0, Math.ceil(s.story / leaves)).map((name, i) => (
                <option key={name} value={i}>
                  卷{volumes[i]} · {name}
                </option>
              ))}
            </select>
            {s.choices
              .slice(history * leaves, (history + 1) * leaves)
              .map((side, i) => (
                <RecordEntry key={history * leaves + i} index={history * leaves + i} side={side} />
              ))
              .reverse()}
          </>
        ))}

      {tab === 2 && (
        <>
          <div>
            <div className="row">
              <h3>历世结局</h3>
              <span className="pill">
                已收录 {s.endings.length} / {endings.length}
              </span>
            </div>
            <p className="muted">每卷 26 回，选乙满 13 回入乙局，否则入甲局。轮回保留已见结局。</p>
          </div>
          <div className="card stack">
            {secret ? (
              <Ending id={16} />
            ) : (
              <>
                <h4>隐藏结局 · 截教秘卷</h4>
                <p className="muted">
                  以「{origins[2].name}」入世，在封神量劫最后一次抉择前读完第 8 章身世「{origins[2].story[7][0]}
                  」。
                </p>
              </>
            )}
          </div>
          {chapters.map((name, i) => (
            <div key={name} className="stack">
              <h4>
                卷{volumes[i]} · {name}
              </h4>
              <div className="grid2">
                {[2 * i, 2 * i + 1].map((id) => (
                  <div key={id} className="card">
                    <span className={id % 2 ? 'mint' : 'gold'}>
                      {id % 2 ? '乙' : '甲'}局 · {endings[id][0]}
                    </span>
                    <p className="muted">{s.endings.includes(id) ? endings[id][1] : '尚未入册'}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  )
}
