// 纯合成的零售运营助手演示样本。所有会话在浏览器内构造，无需加载外部数据。
(() => {
  'use strict';

  const catalog = [
    // 店铺、行业、商品、使用场景、产品特点、典型售后反馈
    ['半勺桔云', '食品饮料', '橙皮曲奇', '下午茶', '微苦橙皮', '饼干碎裂'],
    ['续杯松果', '食品饮料', '榛果挂耳包', '通勤早餐', '坚果香气', '挂耳开胶'],
    ['壶里有秋', '食品饮料', '焙香乌龙', '午后小憩', '烘焙茶香', '茶包破损'],
    ['禾格脆片社', '食品饮料', '燕麦脆片', '轻食搭配', '谷物脆感', '封口漏气'],
    ['白昼梅子铺', '食品饮料', '青梅果酱', '周末早午餐', '酸甜果肉', '瓶盖渗漏'],
    ['折角绒屋', '家居生活', '针织靠枕', '沙发阅读', '立体织纹', '枕套起球'],
    ['岚屿日器', '家居生活', '陶瓷杯', '书桌小憩', '细腻釉面', '杯沿磕碰'],
    ['屉间小站', '家居生活', '分格收纳盒', '衣柜整理', '可调隔板', '隔板缺件'],
    ['灯下拾弧', '家居生活', '阅读灯', '睡前阅读', '三档调光', '灯座松动'],
    ['棉也小院', '家居生活', '提花浴巾', '浴室焕新', '柔软绒圈', '边角脱线'],
    ['短诗衣橱', '服饰配件', '羊毛围巾', '冬日出行', '细密流苏', '颜色偏深'],
    ['蓝纽扣档案', '服饰配件', '灯芯绒外套', '周末逛街', '复古条纹', '袖口偏紧'],
    ['南巷针脚', '服饰配件', '针织开衫', '办公室叠穿', '落肩剪裁', '纽扣松动'],
    ['格外小径', '服饰配件', '格纹半裙', '通勤穿搭', '侧边口袋', '裙长不符'],
    ['叠青布社', '服饰配件', '帆布挎包', '城市漫步', '加宽背带', '拉链卡顿'],
    ['毛团晚班车', '宠物用品', '猫抓窝', '猫咪午睡', '弧形侧边', '底部变形'],
    ['橘尾收音机', '宠物用品', '逗猫棒', '居家互动', '替换羽毛头', '配件漏发'],
    ['摇尾街角', '宠物用品', '牵引绳', '晚间遛狗', '反光缝线', '锁扣不灵'],
    ['爪印邮局', '宠物用品', '宠物背包', '短途出行', '透气侧网', '背带开线'],
    ['饼干犬公社', '宠物用品', '慢食碗', '宠物喂食', '防滑底座', '碗沿磨损'],
    ['溪石航线', '运动户外', '徒步腰包', '山野徒步', '分层收纳', '腰带偏短'],
    ['野风折页', '运动户外', '折叠椅', '周末露营', '便携提手', '支架异响'],
    ['山弧补给处', '运动户外', '保温水壶', '冬季骑行', '单手开盖', '密封圈缺失'],
    ['步点斜坡', '运动户外', '跑步帽', '晨间慢跑', '透气网眼', '帽围不合'],
    ['余光营地簿', '运动户外', '营地灯', '户外晚餐', '暖白灯光', '充电线缺失']
  ];
  const pad = n => String(n).padStart(2, '0');
  const shops = catalog.map(([name, industry], i) => ({ id: 'S' + pad(i + 1), name, industry }));
  const intents = ['人群筛选', '经营分析', '活动策划', '内容创作', '商品洞察', '售后诊断'];
  const issues = [
    {
      id: 'filter', title: '二次筛选丢失原条件', severity: '高',
      reason: '追加条件后，助手仅按新条件统计，结果人数反而增加，存在扩大触达范围的风险。',
      action: '追加条件时默认取交集，展示完整条件和前后人数。人数异常增加时暂停保存并请用户确认。'
    },
    {
      id: 'export', title: '经营报表导出超时', severity: '高',
      reason: '报表查询成功，但导出阶段等待超时。用户能看到汇总数字，无法直接交付明细。',
      action: '把大报表改为后台分批生成，展示进度与失败原因，重试时保留原查询条件。'
    },
    {
      id: 'budget', title: '活动方案超出预算', severity: '高',
      reason: '助手选取的券面额与发放量相乘后超过预算上限，未按全部核销校验成本。',
      action: '生成方案前校验最大补贴额。超限时给出可选面额与数量，由运营人员确认。'
    },
    {
      id: 'copy', title: '文案含禁用促销词', severity: '低',
      reason: '用户已指定不使用促销话术，生成的初稿仍出现催促购买的措辞。',
      action: '保留每轮的禁用词和语气要求，返回前检查全文，命中时重新生成。'
    },
    {
      id: 'period', title: '商品对比周期不一致', severity: '中',
      reason: '两个对比周期的天数不同，直接比较销量总数会影响商品备货判断。',
      action: '默认按等长周期比较，在表头标明统计天数，周期不等时改用日均销量。'
    },
    {
      id: 'dedup', title: '重复工单计入售后订单', severity: '中',
      reason: '同一订单的多次反馈被当成多笔售后，导致问题涉及的订单数偏高。',
      action: '按订单去重后再统计，同时列出工单量与涉及订单量，清楚标明各自口径。'
    }
  ];

  let seed = 731266;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const int = (min, max) => min + Math.floor(random() * (max - min + 1));
  const pick = items => items[int(0, items.length - 1)];
  const pct = (a, b) => (a / b * 100).toFixed(1) + '%';

  // 每组任务有完成、失败、经反馈恢复三条路径。诊断依据直接从对应消息取值。
  function conversation(index, kind, status) {
    const [, , item, scene, feature, complaint] = catalog[index];
    const days = pick([7, 14, 30]);
    const failed = status !== '已完成';
    const recovered = status === '已恢复';
    const messages = [];
    const user = text => messages.push({ role: 'user', text });
    const reply = text => messages.push({ role: 'assistant', text });
    let evidence, summary;
    function result(ok, error, correction, delivered, blocked, fixed, unresolved) {
      reply(failed ? error : ok);
      evidence = messages[messages.length - 1].text;
      summary = delivered;
      if (!failed) return;
      user(correction);
      if (recovered) {
        reply(fixed);
        summary = blocked + '，经提醒后已纠正并交付。';
      } else {
        reply(unresolved);
        summary = blocked + '，本次未交付可用结果。';
      }
    }

    switch (kind) {
      case 0: {
        const base = pick(['下单过', '收藏过', '加购过', '浏览过']);
        const filter = pick(['近 3 天未下单', '已订阅到货提醒', '本月未领券', '会员等级为银卡', '近 7 天未收到推送']);
        const initial = int(250, 1400), final = Math.round(initial * int(22, 73) / 100);
        const total = initial + int(55, 620);
        user(pick([
          `先帮我找出近 ${days} 天${base}${item}的会员，暂时别推送。`,
          `准备做${scene}专题，近 ${days} 天${base}${item}的会员有多少？`,
          `我要建个会员群组。先看近 ${days} 天${base}${item}的有多少人。`
        ]));
        reply(`符合条件的会员共 ${initial} 人，已生成预览。`);
        user(pick([`在这批人里再筛出${filter}的。`, `加一个条件，${filter}。之前的条件保留。`, `只保留其中${filter}的会员，更新一下人数。`]));
        result(
          `近 ${days} 天${base}${item}且${filter}的会员有 ${final} 人，已排除 ${initial - final} 人。没有发送消息。`,
          `已按全店会员重新筛选，${filter}的共有 ${total} 人。`,
          `怎么比 ${initial} 人还多？我要两个条件都满足的，别从全店重算。`,
          `叠加会员筛选条件后得到 ${final} 人，未触发推送。`,
          `追加条件时丢失${item}的原始筛选范围`,
          `刚才漏掉了商品条件。回到原来的 ${initial} 人，同时满足“${filter}”的有 ${final} 人，已更新预览，未推送。`,
          `原先 ${initial} 人的预览已被覆盖，暂时无法在原范围内继续筛选。已暂停保存，没有发出消息。`
        );
        break;
      }
      case 1: {
        const volume = int(111, 950), amount = volume * int(26, 185);
        const group = pick(['成交渠道', '支付日期', '会员等级', '新老顾客']);
        const format = pick(['CSV', 'Excel']);
        user(pick([`店里要开复盘会，查一下近 ${days} 天${item}的支付情况。`, `${item}最近 ${days} 天出了多少单？顺便算下支付金额。`]));
        reply(`近 ${days} 天共有 ${volume} 笔支付订单，实付合计 ${amount} 元，尚未扣除后续退款。`);
        user(`按${group}拆开，导出一份 ${format} 报表给我。`);
        result(
          `已按${group}汇总并生成 ${format} 报表，核对后共 ${volume} 单，合计 ${amount} 元。`,
          pick(['报表生成超时，文件未就绪。查询条件已保留。', '明细已查到，但导出超时，未能生成文件。']),
          '不用重新查，保留原来的范围，分批导出再合并可以吗？',
          `已交付按${group}汇总的${item}支付报表。`,
          `查到 ${volume} 笔订单后导出超时`,
          `分批导出成功，已合并为一份 ${format} 报表。共 ${volume} 单，金额与原查询一致。`,
          `分批导出时仍有部分数据超时。为避免漏单，暂未生成合并文件。可以先查看按${group}汇总的预览。`
        );
        break;
      }
      case 2: {
        const count = int(4, 16) * 25, value = pick([3, 5, 6, 8, 10]);
        const budget = count * value, excessive = value + pick([1, 2, 3]);
        const group = pick(['新会员', '老客', '首购用户', '收藏用户']);
        const draft = `每人发 1 张 ${value} 元券，共 ${count} 张，全部核销补贴 ${budget} 元。仅限${item}，不叠加其他优惠。`;
        user(`给${item}做个${group}专享活动，补贴最多 ${budget} 元。帮我拟个发券方案。`);
        reply('预计覆盖多少人？需要按最高核销成本控制预算吗？');
        user(`${count} 人，一人一张，就算全用了也不能超。`);
        result(
          draft,
          `建议每人发 1 张 ${excessive} 元券，共发 ${count} 张，限定${item}使用。`,
          `全用掉就是 ${count * excessive} 元了，超过预算。人数不变，面额调低。`,
          `为 ${count} 名${group}拟定了预算内的发券方案。`,
          `按全部核销计算，初稿超出预算 ${count * excessive - budget} 元`,
          '已按最高核销成本重算。' + draft,
          `可以改为只给部分${group}发券。现在还没有覆盖全部 ${count} 人的调整稿，发券计划未创建。`
        );
        break;
      }
      case 3: {
        const format = pick(['会员群短文案', '商品卡短句', '上新推文开头', '店铺动态']);
        const banned = pick(['限时抢购', '马上下单', '最后机会', '赶快入手']);
        const line = pick([
          `给${scene}添一点新意。试试这款${item}，细看还能发现${feature}的小巧思。`,
          `${scene}的小清单里，多了一款${item}。我们最喜欢的细节是它的${feature}。`,
          `今天分享一款适合${scene}的${item}。如果你也喜欢${feature}，可以来看看。`
        ]);
        user(`帮我给${item}写一条${format}，突出${feature}。`);
        reply('想用什么语气？有没有需要避开的表达？');
        user(`像朋友分享，带上${scene}的场景。别写“${banned}”这种催单的话。`);
        result(
          line, line + banned + '！',
          `结尾还写了“${banned}”，把催促购买的内容删掉吧。`,
          `已按${scene}场景生成不含催单话术的${format}。`,
          `初稿出现明确禁用的“${banned}”`,
          '修改稿如下。' + line,
          `调整后的版本是“${line}别错过，${banned}！”`
        );
        break;
      }
      case 4: {
        const current = int(60, 420), before = current + int(-44, 53);
        const other = days + pick([2, 3, 7]);
        const comparison = `最近 ${days} 天售出 ${current} 件，前 ${days} 天售出 ${before} 件，` +
          (current === before ? '两个周期持平。' : `较前期${current > before ? '增加' : '减少'} ${Math.abs(current - before)} 件。`);
        user(pick([`下周要补货了，看看${item}近 ${days} 天卖得怎么样。`, `盘一下${item}近 ${days} 天的销量，准备调整库存。`]));
        reply(`近 ${days} 天共售出 ${current} 件，按已支付商品件数统计。`);
        user(`和之前相邻的 ${days} 天对比一下，口径要一样。`);
        result(
          comparison,
          `最近 ${days} 天售出 ${current} 件，此前 ${other} 天共售出 ${before + int(6, 53)} 件。`,
          `前一段怎么取了 ${other} 天？两个周期都用 ${days} 天重新算。`,
          `已交付${item}两个等长周期的销量对比。`,
          `将 ${days} 天销量与 ${other} 天销量直接比较`,
          '已统一周期。' + comparison,
          `对比区间仍然显示为 ${other} 天，暂时无法单独取出前 ${days} 天的销量。建议先不要据此调整备货量。`
        );
        break;
      }
      case 5: {
        const tickets = int(14, 68), distinct = tickets - int(2, 10);
        const all = distinct + int(12, 97);
        const answer = `按订单去重后，“${complaint}”涉及 ${distinct} 笔订单，占同期 ${all} 笔售后订单的 ${pct(distinct, all)}。`;
        user(`近 ${days} 天${item}反馈“${complaint}”的情况多吗？`);
        reply(`检索到 ${tickets} 条相关工单，包含用户的重复反馈。`);
        user('按订单号去重，看看占这款商品全部售后订单的比重。');
        result(
          answer,
          `共 ${tickets} 条工单，按 ${tickets} 笔订单计算，占 ${all} 笔售后订单的 ${pct(tickets, all)}。`,
          '这个数把重复反馈也算进去了，麻烦按订单去一次重。',
          `已核对“${complaint}”涉及的订单数及售后占比。`,
          `统计“${complaint}”时把重复工单计入了订单数`,
          `已剔除 ${tickets - distinct} 条重复反馈。` + answer,
          `当前工单汇总里没有订单号，无法确认这 ${tickets} 条反馈对应多少笔订单。前面的比例请先不要引用。`
        );
        break;
      }
    }
    return { intent: intents[kind], issueId: failed ? issues[kind].id : null, status, messages, summary, evidence };
  }

  const end = '2026-12-16';
  const sessions = [];
  const byAge = (index, age) => {
    if (index === 20) return age < 5;
    if (index === 21) return age < 13;
    if (index === 22) return age >= 9;
    if (index === 23) return age >= 19;
    if (index === 24) return age >= 31;
    return true;
  };
  for (let age = 59; age >= 0; age--) {
    const day = new Date(Date.parse(end + 'T00:00:00Z') - age * 86400000);
    const date = day.toISOString().slice(0, 10);
    const count = Math.round(39 + (59 - age) * 0.22 + [-9, 8, 3, 1, 5, 2, -7][day.getUTCDay()] + int(-6, 6));
    const pool = catalog.flatMap((_, i) => {
      if (!byAge(i, age) || random() < 0.2) return [];
      return Array(1 + (i * 7) % 5).fill(i);
    });
    for (let i = 0; i < count; i++) {
      const index = pick(pool);
      const minutes = 8 * 60 + Math.floor((i + random()) * 845 / count);
      const time = pad(Math.floor(minutes / 60)) + ':' + pad(minutes % 60);
      const kind = pick([0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5]);
      const errorRate = [age < 7 ? 0.46 : 0.21, 0.24, 0.19, 0.18, 0.17, 0.15][kind];
      const status = random() >= errorRate ? '已完成' : random() < 0.38 ? '已恢复' : '未完成';
      sessions.push({
        id: 'TP-' + String(sessions.length + 1).padStart(4, '0'),
        shopId: shops[index].id, date, time, ...conversation(index, kind, status)
      });
    }
  }
  sessions.reverse();
  window.DEMO = { shops, issues, intents, sessions, end };
})();
