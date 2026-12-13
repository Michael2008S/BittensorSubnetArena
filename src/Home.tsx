import { robots, validator, landscape } from './art'
const roles = [
  {
    page: 3,
    art: robots[0],
    name: '矿工经营',
    tag: 'MINER',
    intro: '用 1,000 点组建矿机，在 12 期合约中平衡设备投入和收益。',
  },
  {
    page: 4,
    art: validator,
    name: '验证者值班',
    tag: 'VALIDATOR',
    intro: '检查匿名答卷，用有限的复核机会找出不可靠的贡献。',
  },
  {
    page: 2,
    art: robots[2],
    name: '子网创建者',
    tag: 'SUBNET OWNER',
    intro: '调整评分权重、验证预算和分配方式，预演 100 轮结果。',
  },
]
export function Home({ go }: { go: (page: number) => void }) {
  return (
    <section className="home">
      <div className="role-banner" style={{ backgroundImage: 'url(' + landscape + ')' }}>
        <h1>选择你的角色</h1>
        <p>从一次推理到整个子网，看看谁获得了奖励。</p>
      </div>
      <div className="roles">
        {roles.map((role) => (
          <button key={role.page} className="panel" onClick={() => go(role.page)} aria-label={role.name}>
            <img alt="" src={role.art} />
            <strong>{role.tag}</strong>
            <b>{role.name} →</b>
            <span>{role.intro}</span>
          </button>
        ))}
      </div>
      <div className="role-actions">
        <button className="btn" onClick={() => go(6)}>
          每日挑战
        </button>
        <button className="btn primary" onClick={() => go(0)}>
          新手教程
        </button>
        <button className="btn" onClick={() => go(1)}>
          自由模拟
        </button>
      </div>
    </section>
  )
}
