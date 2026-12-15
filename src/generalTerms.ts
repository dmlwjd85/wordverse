// Opposing readings or concepts are paired, but each has its own context and progress key.
export type Concept = {
  word: string;
  roots: string;
  meaning: string;
  sentence: string;
};
export const conceptKey = (term: Concept) => term.word + '/' + term.roots;
export const groups = ['말과 글의 정확성', '경제와 법률', '논리와 인문'] as const;
export const contrasts: [Concept, Concept][] = [
  [
    {
      word: '초안',
      roots: '草案',
      meaning: '문서를 처음 작성한 원고',
      sentence: '공청회에서는 조례 [초안]을 놓고 시민들이 수정 의견을 냈다.',
    },
    {
      word: '최종안',
      roots: '最終案',
      meaning: '여러 차례 검토를 거쳐 마지막으로 정리한 안',
      sentence: '수정 의견을 모두 반영한 [최종안]을 표결에 부쳤다.',
    },
  ],
  [
    {
      word: '지양',
      roots: '止揚',
      meaning: '더 나은 방향으로 나아가기 위해 어떤 방식을 삼가는 일',
      sentence: '평가 위원회는 순위만으로 학교를 판단하는 관행을 [지양]하기로 했다.',
    },
    {
      word: '지향',
      roots: '志向',
      meaning: '어떤 목표로 뜻을 모아 나아가는 일',
      sentence: '이 도서관이 [지향]하는 가치는 누구에게나 열린 배움이다.',
    },
  ],
  [
    {
      word: '결재',
      roots: '決裁',
      meaning: '권한이 있는 사람이 제출된 안건을 승인함',
      sentence: '팀장이 출장 계획서에 [결재]를 마친 뒤 기차표를 예매했다.',
    },
    {
      word: '결제',
      roots: '決濟',
      meaning: '거래에서 대금을 치러 채무를 마무리함',
      sentence: '기차표 대금은 법인 카드로 [결제]했다.',
    },
  ],
  [
    {
      word: '유보',
      roots: '留保',
      meaning: '결정이나 실행을 뒤로 미루어 둠',
      sentence: '자료가 더 필요해 위원들은 판단을 [유보]했다.',
    },
    {
      word: '유예',
      roots: '猶豫',
      meaning: '정해진 일을 집행할 시기를 늦추어 줌',
      sentence: '납부 의무는 유지하되 세금 납부를 석 달간 [유예]했다.',
    },
  ],
  [
    {
      word: '개정',
      roots: '改正',
      meaning: '규정이나 법률의 내용을 고쳐 바로잡음',
      sentence: '시의회는 기존 조례의 지원 대상과 한도를 [개정]했다.',
    },
    {
      word: '제정',
      roots: '制定',
      meaning: '법률이나 규칙을 처음으로 정함',
      sentence: '마을 기록을 보존하기 위한 첫 조례를 [제정]했다.',
    },
  ],
  [
    {
      word: '인용',
      roots: '引用',
      meaning: '다른 사람의 말이나 글을 끌어다 씀',
      sentence: '연구자는 보고서 첫머리에 판결문 한 대목을 [인용]했다.',
    },
    {
      word: '인용',
      roots: '認容',
      meaning: '법원 등이 신청인의 요구를 받아들임',
      sentence: '법원은 신청인의 주장을 받아들여 가처분 신청을 [인용]했다.',
    },
  ],
  [
    {
      word: '반증',
      roots: '反證',
      meaning: '주장과 모순되는 사실을 들어 그 주장이 틀렸음을 보임',
      sentence: '검은 백조 한 마리의 발견은 모든 백조가 희다는 주장에 대한 [반증]이다.',
    },
    {
      word: '방증',
      roots: '傍證',
      meaning: '주변 사실을 들어 주장을 간접적으로 뒷받침함',
      sentence: '옛 항구에서 나온 외국 화폐는 지역 간 교류가 활발했음을 보여 주는 [방증]이다.',
    },
  ],
  [
    {
      word: '재고',
      roots: '再考',
      meaning: '이미 내린 판단을 다시 생각함',
      sentence: '새 자료를 본 위원은 이미 내린 결정의 [재고]를 요청했다.',
    },
    {
      word: '재고',
      roots: '在庫',
      meaning: '창고나 점포에 남아 있는 물품',
      sentence: '판매가 예상보다 빨라 창고의 [재고]가 바닥났다.',
    },
  ],
  [
    {
      word: '채권',
      roots: '債權',
      meaning: '특정인에게 일정한 행위를 요구할 수 있는 권리',
      sentence: '돈을 빌려준 사람은 원금 반환을 청구할 [채권]을 갖는다.',
    },
    {
      word: '채권',
      roots: '債券',
      meaning: '정부나 기업 등이 돈을 빌리면서 발행하는 유가 증권',
      sentence: '회사는 공장 증설 자금을 마련하려고 만기 5년의 [채권]을 발행했다.',
    },
  ],
  [
    {
      word: '명목',
      roots: '名目',
      meaning: '물가 변동을 조정하지 않은 화폐 금액 기준',
      sentence: '이번 급여 명세서에 찍힌 금액을 기준으로 보면 [명목] 임금이 올랐다.',
    },
    {
      word: '실질',
      roots: '實質',
      meaning: '물가 변동을 반영해 구매력으로 환산한 기준',
      sentence: '월급 인상률보다 물가 상승률이 높아 [실질] 임금은 줄었다.',
    },
  ],
  [
    {
      word: '수입',
      roots: '收入',
      meaning: '개인이나 단체가 벌어들이는 돈',
      sentence: '임대료가 이 가구의 월 [수입]에서 차지하는 비중은 절반이다.',
    },
    {
      word: '수입',
      roots: '輸入',
      meaning: '외국에서 상품이나 서비스를 사들임',
      sentence: '국내 생산량이 줄어 해외에서 밀을 [수입]했다.',
    },
  ],
  [
    {
      word: '흑자',
      roots: '黑字',
      meaning: '수입이 지출을 초과한 상태',
      sentence: '올해 극장의 입장료 수입이 총비용을 웃돌아 [흑자]를 냈다.',
    },
    {
      word: '적자',
      roots: '赤字',
      meaning: '지출이 수입을 초과한 상태',
      sentence: '운송비 상승으로 총지출이 매출을 넘어 [적자]를 기록했다.',
    },
  ],
  [
    {
      word: '가결',
      roots: '可決',
      meaning: '회의에서 제안된 안건을 통과시킴',
      sentence: '재석 의원 전원이 찬성해 예산안이 [가결]되었다.',
    },
    {
      word: '부결',
      roots: '否決',
      meaning: '회의에서 안건이 통과되지 않음',
      sentence: '찬성표가 의결 정족수에 미달해 수정안은 [부결]되었다.',
    },
  ],
  [
    {
      word: '기각',
      roots: '棄却',
      meaning: '청구의 내용을 심리한 뒤 이유가 없다고 판단해 받아들이지 않음',
      sentence: '법원은 증거를 모두 살핀 뒤 손해가 입증되지 않아 청구를 [기각]했다.',
    },
    {
      word: '각하',
      roots: '却下',
      meaning: '소송 요건을 갖추지 못해 본안 판단 없이 소송을 끝냄',
      sentence: '제소 기간을 넘겨 제기한 소송을 법원은 본안 심리 없이 [각하]했다.',
    },
  ],
  [
    {
      word: '비준',
      roots: '批准',
      meaning: '국가가 조약에 구속되겠다는 동의를 정식으로 확정하는 절차',
      sentence: '두 국가는 조약 문안에 서명한 뒤 국내 절차를 마치고 [비준] 문서를 교환했다.',
    },
    {
      word: '서명',
      roots: '署名',
      meaning: '문서에 자기 이름을 직접 적는 행위',
      sentence: '대표들은 합의문 마지막 장에 각자의 이름을 직접 적어 [서명]했다.',
    },
  ],
  [
    {
      word: '귀속',
      roots: '歸屬',
      meaning: '권리나 책임이 어떤 주체에 돌아가 속함',
      sentence: '계약서에는 연구 성과에 대한 권리가 어느 기관에 [귀속]되는지 명시했다.',
    },
    {
      word: '구속',
      roots: '拘束',
      meaning: '행동이나 판단의 자유를 제한함',
      sentence: '중재 판정은 양쪽 당사자를 법적으로 [구속]한다.',
    },
  ],
  [
    {
      word: '연역',
      roots: '演繹',
      meaning: '전제가 참이면 결론도 반드시 참이 되는 추론',
      sentence:
        '모든 포유류가 척추동물이고 고래가 포유류이므로 고래도 척추동물이라는 추론은 [연역]이다.',
    },
    {
      word: '귀납',
      roots: '歸納',
      meaning: '관찰한 사례를 토대로 일반적인 결론을 이끌어 내는 추론',
      sentence:
        '여러 금속을 가열해 본 뒤 금속은 대체로 열을 받으면 팽창한다고 일반화한 것은 [귀납]이다.',
    },
  ],
  [
    {
      word: '상관',
      roots: '相關',
      meaning: '두 변수가 함께 변하는 통계적 관계',
      sentence: '두 지역에서 기온과 냉방 전력 사용량 사이에 양의 [상관]이 관찰되었다.',
    },
    {
      word: '인과',
      roots: '因果',
      meaning: '한 현상이 다른 현상을 일으키는 관계',
      sentence:
        '다른 조건을 통제한 실험을 통해 비료가 작물의 생장을 촉진한다는 [인과] 관계를 확인했다.',
    },
  ],
  [
    {
      word: '필요조건',
      roots: '必要條件',
      meaning: '어떤 결과가 성립하려면 반드시 충족해야 하는 조건',
      sentence:
        '정수가 4의 배수가 되려면 짝수여야 한다. 이때 짝수라는 것은 4의 배수가 되기 위한 [필요조건]이다.',
    },
    {
      word: '충분조건',
      roots: '充分條件',
      meaning: '그것이 충족되면 어떤 결과의 성립이 보장되는 조건',
      sentence:
        '어떤 정수가 4의 배수라면 반드시 짝수다. 4의 배수라는 것은 짝수가 되기 위한 [충분조건]이다.',
    },
  ],
  [
    {
      word: '내포',
      roots: '內包',
      meaning: '한 개념이 뜻하는 속성의 집합',
      sentence:
        '삼각형이라는 개념의 [내포]를 설명하려면 세 선분으로 둘러싸인 평면 도형이라는 속성을 밝혀야 한다.',
    },
    {
      word: '외연',
      roots: '外延',
      meaning: '한 개념이 적용되는 대상의 범위',
      sentence: '삼각형이라는 개념의 [외연]에는 모든 정삼각형과 직각삼각형이 포함된다.',
    },
  ],
  [
    {
      word: '실증',
      roots: '實證',
      meaning: '관찰이나 실험 등 구체적인 자료로 사실을 밝힘',
      sentence: '연구팀은 정책 시행 전후의 고용 자료를 수집해 정책 효과를 [실증] 분석했다.',
    },
    {
      word: '규범',
      roots: '規範',
      meaning: '행동이나 판단이 따라야 할 기준',
      sentence: '공직자는 이해관계를 공개해야 한다는 원칙은 공직 사회의 행동 [규범]이다.',
    },
  ],
  [
    {
      word: '통시적',
      roots: '通時的',
      meaning: '시간의 흐름에 따라 변화 과정을 살피는 관점',
      sentence: '중세부터 오늘날까지 우리말 높임법이 어떻게 변했는지 살피는 연구는 [통시적]이다.',
    },
    {
      word: '공시적',
      roots: '共時的',
      meaning: '한 시점의 체계와 관계를 살피는 관점',
      sentence: '같은 시기 여러 지역에서 쓰인 높임 표현의 체계를 비교하는 연구는 [공시적]이다.',
    },
  ],
  [
    {
      word: '환유',
      roots: '換喩',
      meaning: '가까이 관련된 다른 대상의 이름을 빌려 표현함',
      sentence: '‘온 극장이 박수를 보냈다’에서 장소를 빌려 관객을 가리킨 표현은 [환유]다.',
    },
    {
      word: '은유',
      roots: '隱喩',
      meaning: '두 대상의 유사성을 바탕으로 하나를 다른 하나로 표현함',
      sentence: '‘기억은 낡은 서랍이다’에서 두 대상의 닮은 점을 이용한 표현은 [은유]다.',
    },
  ],
  [
    {
      word: '자율',
      roots: '自律',
      meaning: '스스로 세운 원칙에 따라 행동을 다스림',
      sentence: '구성원이 스스로 정한 원칙에 따라 행동하는 조직은 [자율]을 중시한다.',
    },
    {
      word: '타율',
      roots: '他律',
      meaning: '외부에서 주어진 규칙이나 지시에 따라 행동함',
      sentence: '외부의 감시와 처벌에만 의존해 질서를 지키는 방식은 [타율]에 가깝다.',
    },
  ],
];

const known = new Set(contrasts.flat().map(conceptKey));
export function generalRecord(raw: unknown): { general?: string[] } {
  if (!Array.isArray(raw)) return {};
  const ids = [...new Set(raw.filter((id) => typeof id === 'string' && known.has(id)))];
  return ids.length ? { general: ids } : {};
}
