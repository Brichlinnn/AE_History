/**
 * Transatlantic / jointly significant event seeds.
 * Tuple layout is documented in events-uk.mjs. All records are seed status.
 */
export const sharedEvents = [
  ["stamp-act-1765", "1765-03-22", null, "london", "BOTH", "politics", 4, "英国议会通过《印花税法》", "Stamp Act 1765 receives royal assent", "英国议会通过《印花税法》，要求北美殖民地的印刷品必须使用加盖印花税票的纸张，这是英国首次直接向殖民地征收内部税，引发“无代表不纳税”的广泛抗议。", "Stamp Act 1765"],
  ["treaty-of-paris-1783", "1783-09-03", null, "paris", "BOTH", "treaty", 5, "《巴黎条约》签署", "Treaty of Paris (1783) signed", "英国与美国代表在巴黎签署和约，英国承认北美十三殖民地独立，并划定美国西至密西西比河、北至五大湖的边界；美国独立战争正式结束。", "Treaty of Paris (1783)"],
  ["burning-of-washington", "1814-08-24", null, "washington-dc", "UK", "war", 5, "英军焚烧华盛顿", "Burning of Washington", "英军在布莱登斯堡战役后进入华盛顿，焚毁白宫、国会大厦及其他公共建筑，以报复美军焚烧上加拿大约克镇；第一夫人多莉·麦迪逊抢出了华盛顿肖像。", "Burning of Washington"],
  ["treaty-of-ghent", "1814-12-24", null, "ghent", "BOTH", "treaty", 5, "《根特条约》签署", "Treaty of Ghent", "英美代表在比利时根特签署和约，结束1812年战争，恢复战前领土状态；由于通信滞后，新奥尔良战役在条约签署后仍于1815年1月打响。", "Treaty of Ghent"],
  ["oregon-treaty", "1846-06-15", null, "washington-dc", "BOTH", "treaty", 4, "《俄勒冈条约》签署", "Oregon Treaty", "美国与英国签署条约，以北纬49度线划分俄勒冈地区的英美边界，结束两国在太平洋西北地区长达数十年的领土争端。", "Oregon Treaty"],
  ["titanic-sinking", "1912-04-15", null, "titanic-wreck", "BOTH", "disaster", 5, "泰坦尼克号沉没", "Sinking of the Titanic", "英国皇家邮轮“泰坦尼克号”在处女航中撞上冰山，于4月15日凌晨沉没，约1500人丧生；这场灾难促使国际社会改革海上救生与无线电安全规则。", "Sinking of the Titanic"],
  ["lusitania-sinking", "1915-05-07", null, "lusitania-wreck", "BOTH", "war", 5, "卢西塔尼亚号被德国潜艇击沉", "Sinking of the Lusitania", "德国U型潜艇在爱尔兰外海击沉英国客轮“卢西塔尼亚号”，造成1198人死亡，其中包括128名美国公民；事件激起英美强烈反德情绪，推动美国最终参战。", "RMS Lusitania"],
  ["armistice-1918", "1918-11-11", null, "compiegne", "BOTH", "treaty", 5, "第一次世界大战停战", "Armistice of 11 November 1918", "德国与协约国代表在法国贡比涅森林的火车车厢内签署停战协定，西线战斗于当日11时停止，第一次世界大战结束。", "Armistice of 11 November 1918"],
  ["treaty-of-versailles-1919", "1919-06-28", null, "versailles", "BOTH", "treaty", 5, "《凡尔赛条约》签署", "Treaty of Versailles", "在巴黎和会五个月谈判后，协约国与德国在凡尔赛宫镜厅签署和约；条约要求德国承担战争责任、割让领土并支付赔款，也建立国际联盟，埋下二战隐患。", "Treaty of Versailles"],
  ["atlantic-charter", "1941-08-14", null, "placentia-bay", "BOTH", "treaty", 5, "《大西洋宪章》发表", "Atlantic Charter", "美国总统富兰克林·罗斯福与英国首相温斯顿·丘吉尔在纽芬兰普拉森舍湾的军舰上会晤并发表联合声明，提出民族自决、自由贸易与战后和平等原则。", "Atlantic Charter"],
  ["d-day-normandy", "1944-06-06", null, "normandy", "BOTH", "war", 5, "诺曼底登陆", "Normandy landings", "美、英、加等国盟军在法国诺曼底海滩发动代号“霸王行动”的大规模两栖登陆，首日约15.6万人上岸；这开辟了欧洲第二战场，加速纳粹德国的崩溃。", "Normandy landings"],
  ["ve-day", "1945-05-08", null, "london", "BOTH", "society", 5, "欧洲胜利日", "Victory in Europe Day", "德国无条件投降书生效，英国与美国等盟国庆祝欧洲战事结束；伦敦民众聚集在白金汉宫与特拉法尔加广场，丘吉尔发表广播讲话。", "Victory in Europe Day"],
  ["japanese-surrender", "1945-09-02", null, "tokyo-bay", "BOTH", "war", 5, "日本签署投降书", "Surrender of Japan", "日本外相重光葵与参谋总长梅津美治郎在东京湾美国战列舰“密苏里号”上签署投降书，盟军最高统帅麦克阿瑟主持仪式，第二次世界大战正式结束。", "Surrender of Japan"],
  ["berlin-airlift", "1948-06-24", "1949-05-12", "berlin", "BOTH", "politics", 5, "第一次柏林危机与空运", "Berlin Blockade", "苏联封锁西柏林对外陆路通道，美英法组织空运，在近一年内飞行27万余架次向西柏林运送逾230万吨物资；1949年5月苏联解除封锁。", "Berlin Blockade"],
  ["nato-founded", "1949-04-04", null, "washington-dc", "BOTH", "treaty", 5, "北大西洋公约组织成立", "NATO", "美国、英国、加拿大等12国在华盛顿签署《北大西洋公约》，建立集体防御组织；公约规定对任一成员国的武装攻击即视为对全体成员国的攻击。", "NATO"],
  ["live-aid", "1985-07-13", null, "london", "BOTH", "culture", 4, "“拯救生命”慈善演唱会", "Live Aid", "为埃塞俄比亚饥荒筹款的“拯救生命”演唱会在伦敦温布利球场与美国费城约翰·F·肯尼迪体育场同时举行，全球约15亿观众收看，筹得约1.5亿英镑。", "Live Aid"],
  ["iraq-war-2003", "2003-03-20", null, "baghdad", "BOTH", "war", 4, "伊拉克战争爆发", "Iraq War", "美国与英国等国组成的联军未经联合国安理会新授权，对萨达姆·侯赛因政权发动军事打击，巴格达遭空袭；美军于4月9日攻入巴格达。", "Iraq War"],

  // ── Content-gap additions (audit 2026-12-26): all remain seed until their source articles are checked. ──
  ["korean-war-begins", "1950-06-25", null, "seoul", "BOTH", "war", 5, "朝鲜战争爆发", "Korean War begins", "朝鲜人民军越过三八线向南进攻，朝鲜战争爆发；美国与英国等联合国军随后介入支援韩国，战争于1953年以停战协定告终。", "Korean War"],
  ["berlin-wall-built", "1961-08-13", null, "berlin", "BOTH", "politics", 5, "柏林墙开始修建", "Berlin Wall is built", "东德当局在柏林一夜之间设置路障并开始修建柏林墙，切断东柏林与西柏林的往来；它成为冷战分裂与对峙的象征，直至1989年11月被开放。", "Berlin Wall"],
  ["soviet-union-dissolved", "1991-12-26", null, "moscow", "OTHER", "politics", 5, "苏联正式解体", "Dissolution of the Soviet Union", "苏联最高苏维埃共和国院通过宣言，确认苏联作为国家与政治主体终止存在；俄罗斯联邦继承其联合国安理会席位与核武库，冷战由此结束。", "Dissolution of the Soviet Union"],
  ["us-invasion-afghanistan-2001", "2001-10-07", null, "kabul", "BOTH", "war", 5, "美军与英军对阿富汗发动军事行动", "United States invasion of Afghanistan begins", "在9·11袭击后，美国与英国部队对阿富汗塔利班政权和基地组织目标发动空袭，开启持续近二十年的阿富汗战争；反恐战争由此进一步扩大。", "United States invasion of Afghanistan"],
];
