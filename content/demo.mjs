const examples = {
  en: [
    ['Research', 'Open-water observatory pilots a shared data catalogue', 'In this fictional scenario, three institutes agree on a common catalogue for water-quality readings. The trial covers a single season before the groups decide whether to extend it.', 'A common format could make results easier to compare. The trial does not establish that measurements from different instruments are equivalent.'],
    ['Economy', 'Harbour freight pilot publishes its first monthly figures', 'A fictional port authority publishes aggregate figures for a revised booking system. The sample covers one terminal and does not include disruptions at other ports.', 'The figures illustrate how a brief distinguishes a local pilot from a general trend.'],
    ['Technology', 'Libraries test an offline catalogue for low-connectivity areas', 'In this invented pilot, library staff can take an encrypted copy of the catalogue to a remote branch and submit updates when the connection returns.', 'The offline workflow could improve access. The example provides no evidence about cost or wider adoption.'],
  ],
  zh: [
    ['科学', '虚构观测机构试用共享水质数据目录', '三个虚构的研究机构同意试用统一目录，汇总水质读数。试验只覆盖一个季节，之后才会决定是否扩大。', '统一格式方便比较，但试验没有证明不同仪器的测量结果可以互换。'],
    ['经济', '虚构港口发布货运试点首月数据', '一个虚构港务机构公布了新版预约系统的汇总数字。样本只涉及一个码头，未覆盖其他港口的中断。', '这一条演示如何区分局部试点数据和行业趋势。'],
    ['科技', '虚构图书馆测试离线目录', '在这个虚构试点中，工作人员把加密的目录副本带到网络不稳定的分馆，恢复连接后再同步更新。', '离线流程可能方便使用，但示例没有提供成本或推广效果的证据。'],
  ],
};

export function demoEdition(input, locale, detail) {
  const brief = structuredClone(input);
  const zh = locale === 'zh';
  const items = () => brief.sections.flatMap(section => section.items);
  if (brief.kind === 'daily') {
    const count = { concise: 1, standard: 2, detailed: 3 }[detail];
    const lead = examples[locale][0];
    brief.sections[0].title = lead[0];
    const original = structuredClone(items()[0]);
    Object.assign(items()[0], {
      headline: lead[1], summary: lead[2], why_it_matters: lead[3],
    });
    brief.bluf = [
      zh ? '科研：三家机构将试用统一的水质数据目录。' : 'Research: Three institutes will test a shared water-quality catalogue.',
      zh ? '货运：港口首月数据只覆盖一个码头。' : 'Freight: The port’s first month of data covers one terminal.',
    ].slice(0, count);
    for (const [index, [title, headline, summary, why_it_matters]] of examples[locale].slice(1, count).entries()) {
      brief.sections.push({ title, items: [{
        headline, summary, why_it_matters, confidence: 'low',
        sources: [{ url: 'https://example.org/fictional/' + (index + 1), publisher: zh ? '虚构来源' : 'Fictional source' }],
      }] });
    }
    brief.sections.push({ title: zh ? '地区动态' : 'Regional update', items: [original] });
    if (detail === 'concise') {
      for (const item of items()) {
        item.summary = item.summary.split(/(?<=[。.!?])\s*/u)[0];
        delete item.why_it_matters;
      }
    } else if (detail === 'detailed') {
      items()[0].summary += zh
        ? '\n\n试点团队主张先统一格式，仪器团队建议先做校准对照。双方同意保留原始读数。'
        : '\n\nThe pilot team wants to standardize the format first. The instrumentation team wants a calibration comparison first. Both propose keeping the raw readings during the trial.';
      items()[0].sources.push({ url: 'https://example.org/fictional/calibration', publisher: zh ? '虚构校准小组' : 'Fictional calibration group' });
    }
  } else {
    const limit = { concise: 2, standard: 3, detailed: 4 }[detail];
    brief.bluf = [zh ? '公共项目：各方分别关注服务覆盖、机构协作和成本。' : 'Public programme: Commentators prioritize access, coordination and cost differently.',
      zh ? '争议：应按新增覆盖、协作效率，还是预算执行评估成效？' : 'The dispute is over what to measure first: coverage, coordination or spending.'].slice(0, detail === 'concise' ? 1 : 2);
    for (const item of items()) {
      if (item.voices) item.voices = item.voices.slice(0, limit);
      if (detail === 'detailed') {
        item.synthesis = zh
          ? '支持扩大覆盖的一方把服务可及性当成首要指标，预算派则优先问投入能否核查。按地区同时公开覆盖率、协作成本和预算执行数据，能让各方在同一套数字上讨论。'
          : 'The access argument asks who gains service, while the budget argument asks what the programme costs. Publishing coverage, coordination costs and spending by region would let readers compare both claims using the same figures.';
      }
      if (detail === 'concise') {
        delete item.synthesis;
        for (const voice of item.voices || []) {
          delete voice.funding;
          delete voice.evidence;
          delete voice.reasoning;
          delete voice.counterpoint;
        }
      }
    }
  }
  if (detail === 'concise') brief.watchlist = [];
  return brief;
}
