'use strict';
/* =========================================================
   story.js — 등장인물 · 단서 · 맵 · 대화 데이터
   (대화 함수는 main.js 의 전역 G 를 실행 시점에 참조)
   ========================================================= */
const STORY = (() => {
  const has = id => !!G.state.clues[id];
  const flag = k => !!G.state.flags[k];
  const setF = (k, v = true) => { G.state.flags[k] = v; };

  /* ---------------- 등장인물 ---------------- */
  const PEOPLE = {
    A: { name: '강이안', role: '주인공 · 2학년 · 학생회 행사기획부', desc: '차분하고 신중한 관찰파. 말과 행동의 작은 차이, 물건의 위치 변화를 잘 기억한다. 축제 부스 배치·동선·일정을 맡았다. 성급한 결론을 싫어하지만 가끔 결정을 미룬다.', look: null },
    B: { name: '문하린', role: '조사 파트너 · 2학년 · 학생회 홍보부', desc: '활발하고 사교적인 이안의 오랜 친구. 포스터·안내문·학생 안내 담당. 누구에게나 먼저 말을 걸고 직감으로 추측을 내놓지만, 그 추측이 늘 맞지는 않는다.', look: { hair: '#4a2c22', style: 'long', wavy: true, skirt: true, ribbon: true, tie: '#c8323c', eye: '#5a3024', socks: 'white', strap: true } },
    SY: { name: '한서윤', role: '학생회장 · 2학년', desc: '학생회와 축제 운영을 관리한다. 정돈된 말투와 행동, 강한 책임감. 겉으론 침착하지만 다른 사람을 실망시키는 것을 두려워한다.', look: { hair: '#1d1b26', style: 'long', skirt: true, tie: '#2c5ab0', band: '#f4f0ea', armband: '#e8c547', eye: '#2a2438', socks: 'black' } },
    NR: { name: '정나리', role: '미술부장 · 2학년', desc: '축제 장식과 전시 공간 준비 담당. 창의적이고 직설적인 행동파로 자기 작품에 자부심이 있다. 수아의 체험 부스도 돕는다. 억울하면 감정을 숨기지 못한다.', look: { hair: '#a3563a', style: 'bob', skirt: true, ribbon: true, tie: '#e8c547', beret: '#c8403c', apron: '#e8d9b5', paint: true, eye: '#6a3a24', socks: 'white' } },
    MJ: { name: '강민준', role: '방송부장 · 2학년', desc: '방송실과 무대 장비 담당. 논리적이고 꼼꼼해서 시간과 일정을 기록으로 남기는 습관이 있다. 무뚝뚝해 보여도 책임감이 강하다.', look: { hair: '#22222a', style: 'short', tie: '#c8323c', phones: true, spiky: true, eye: '#2a2228' } },
    JH: { name: '최지호', role: '청소 당번 · 1학년', desc: '사람들 앞에서 말하는 걸 어려워하지만 주변을 세심하게 보고 잘 기억한다. 자기 말이 누군가에게 영향을 줄까 봐 증언을 망설인다.', look: { hair: '#6a4a30', style: 'short', tie: '#3e8a4a', glasses: true, eye: '#3a4a3a', strap: true } },
    SA: { name: '윤수아', role: '체험 부스 담당 · 2학년', desc: '별 키링 만들기 체험 부스를 운영한다. 상냥하고 꼼꼼하며 만들기와 장식을 좋아한다. 장식 준비는 나리와 함께했다.', look: { hair: '#6a4026', style: 'pony', scrunchie: '#f3c23b', skirt: true, apron: '#f0c040', eye: '#4a2c24', socks: 'white' }, },
    DY: { name: '박도윤', role: '체육 행사 지원 · 2학년', desc: '축구장·트랙·무대 주변 준비를 돕는다. 장난기 많고 생각보다 몸이 먼저 움직이지만, 친구가 곤란하면 먼저 나선다. 민준의 장비 설치도 거든다.', look: { hair: '#3a2a20', style: 'short', spiky: true, top: '#26325a', track: true, tie: '#c8323c', shoes: 'dark', eye: '#3a2420' }, hidden: true },
    VS: { name: '방문객', role: '', desc: '', look: { hair: '#7a4a2a', style: 'pony', scrunchie: '#f3c23b', skirt: true, casual: 'hoodie', top: '#c0503c', socks: 'black', shoes: 'sneaker', strap: true, eye: '#4a2c24' }, hidden: true },
    C1: { name: '분식 부스 하늘', role: '2학년 · 분식 부스 담당', desc: '', hidden: true },
    C4: { name: '손님', role: '', desc: '', hidden: true },
    C2: { name: '고리 던지기 준서', role: '1학년 · 고리 던지기 부스', desc: '', hidden: true },
    C5: { name: '같은 모양 찾기 은비', role: '1학년 · 같은 모양 찾기 부스', desc: '', hidden: true },
    C3: { name: '포토 부스 해솔', role: '2학년 · 사진부', desc: '', hidden: true },
    T1: { name: '이정민 선생님', role: '사회 교사 · 학생회 담당', desc: '30대 후반. 학생회 지도와 축제 전체 일정·운영을 맡는다. 차분하고 현실적이며, 확인되지 않은 사실로 누군가를 의심하지 말라고 당부한다.', look: { hair: '#3a2a22', style: 'short', casual: 'sweater', top: '#3c4660', shoes: 'sneaker', eye: '#2a2228' } },
    T2: { name: '박서진 선생님', role: '미술 교사 · 미술부 지도', desc: '30대 초반. 축제 장식·전시 공간·재료 관리와 부스·무대 설치를 지원한다. 세심하고 친절하지만 판단은 학생들이 직접 하게 둔다.', look: { hair: '#40261e', style: 'pony', casual: 'hoodie', top: '#3f8a86', socks: 'black', shoes: 'sneaker', eye: '#4a2c24' } },
    VS2: { name: '방문객', role: '', desc: '', look: { hair: '#22222a', style: 'short', casual: 'sweater', top: '#6a8a64', shoes: 'sneaker', strap: true, eye: '#2a2228' }, hidden: true },
  };
  const NOTE_PEOPLE = ['A', 'B', 'SY', 'NR', 'MJ', 'JH'];

  /* ---------------- 단서 ---------------- */
  /* ---------------- 단서 ----------------
     v13: desc에는 실제로 보고 들은 사실만 적는다(해석·결론 없음). found = 발견했을 때의 상황. */
  const CLUES = [
    { id: 'c1', image: 'assets/clues/clue_c1.png', key: true, title: '흠집 없는 진열장', place: '전시실 · 유리 진열장', desc: '유리 진열장 안이 비어 있다. 받침대가 놓였던 자리에 네모난 먼지 자국만 남았다.\n유리에 금 간 곳이 없다. 자물쇠와 경첩에도 긁힌 자국이 보이지 않는다.', found: '사건 소식을 들은 직후 직접 살펴보았다.' },
    { id: 'c2', image: 'assets/clues/clue_c2.png', key: true, title: '진열장 열쇠 대여 기록', place: '학생회실 · 책상 위 기록부', desc: '[오늘] 10:05 전시실 진열장 열쇠\n대여자 칸: 한서윤(학생회장) / 반납: 10:32\n비고란은 비어 있다.', found: '책상 위에 펼쳐져 있었다.' },
    { id: 'c3', image: 'assets/clues/clue_c3.png', key: true, title: '개막식 방송 큐시트', place: '본관 복도 · 방송부장 민준', desc: '10:00~10:20 개막식 — 전교생 운동장 집합 안내 방송.\n10:05 "회장 인사" → "부회장 인사"로 변경.\n메모: "회장 — 무전, 급한 일로 이석".', found: '민준이 개막식 상황을 설명하며 보여 주었다.' },
    { id: 'c4', image: 'assets/clues/clue_c4.png', key: true, title: '남색 천 보따리 목격', place: '본관 복도 · 1학년 지호', desc: '10시 10분쯤, 긴 머리 학생이 남색 천에 감싼 물건을 두 팔로 조심스럽게 안고 미술실 쪽으로 걸어갔다.\n지호는 뒷모습만 보았다.', found: '청소 중이던 지호가 머뭇거리다 이야기해 주었다.' },
    { id: 'c5', image: 'assets/clues/clue_c5.png', key: true, title: '남색 천과 은색 퍼티', place: '미술실 · 작업대', desc: '남색 벨벳 천 조각과 은색 금속용 퍼티.\n천 조각의 가장자리는 가위로 반듯하게 잘려 있다.\n퍼티 뚜껑이 열려 있고, 작업대에 덜 마른 은색 자국이 남아 있다.', found: '작업대 위에 그대로 놓여 있었다.' },
    { id: 'c6', image: 'assets/clues/clue_c6.png', key: true, title: '받침대 수리 일지', place: '미술실 · 작업 일지', desc: '"별 트로피 받침대 — 나사 구멍 헐거움, 흔들림 심함.\n은색 퍼티로 보강, 건조 2시간. 폐회식 전 완료 예정. — S.Y."', found: '작은 책상 위에 오늘 날짜로 펼쳐져 있었다.' },
    { id: 'c7', image: 'assets/clues/clue_c7.png', key: true, title: '1998년 축제 기록집', place: '도서관 · 학교 역사 자료 서가', desc: '"별의 상징"은 1998년 학생들이 함께 만든 트로피다. 밑면에 약속의 문구를 새기고 매년 폐회식에서 다 함께 읽었다고 적혀 있다.\n2008년 이후로는 이 순서에 대한 기록이 없다.', found: '서가에서 찾았다.' },
    { id: 'c8', image: 'assets/clues/clue_c8.png', key: true, title: '서윤의 바뀐 진술', place: '학생회실 · 서윤과의 대화', desc: '처음: "개막식 내내 운동장 무대 옆에 있었다." "열쇠는 어제부터 보관함에 있었다."\n기록을 본 뒤: "그 시간에 나는 운동장에 없었어. 이유는 폐회식 전까지 말할 수 없어."', found: '열쇠 대여 기록과 방송 큐시트를 차례로 보여 주자 말을 바꾸었다.' },
    { id: 'x1', image: 'assets/clues/clue_x1.png', key: false, title: '함께 사라진 받침대', place: '전시실 · 전시 안내문', desc: '안내문: "별의 상징과 원목 받침대 (1998)".\n진열장에서 트로피와 원목 받침대가 함께 없어졌다. 받침대는 트로피보다 크고 무겁다.', found: '진열장 옆 전시 안내문을 읽었다.' },
    { id: 'x2', image: 'assets/clues/clue_x2.png', key: false, title: '복도의 남색 실오라기', place: '본관 복도 · 미술실 앞 바닥', desc: '미술실 문 앞 바닥에 남색 실오라기 몇 가닥이 떨어져 있다. 벨벳 천의 실과 굵기가 비슷하다.', found: '복도를 지나다 보았다.' },
    { id: 'x3', image: 'assets/clues/clue_x3.png', key: false, title: '기록집 대출 카드', place: '도서관 · 대출 데스크', desc: '1998년 축제 기록집\n대출자: 한서윤 (3일 전)\n반납: 오늘 08:40', found: '데스크의 카드 상자에서 확인했다.' },
    { id: 'x4', image: 'assets/clues/clue_x4.png', key: false, title: '학생회 행사 일정표', place: '학생회실 · 화이트보드', desc: '17:00 폐회식 — 별의 상징 공개\n그 아래 연필로 작게 덧붙인 메모:\n"+ 특별 순서(회장) — 오래된 약속?"', found: '화이트보드에 적혀 있었다.' },
  ];
  const CLUE = Object.fromEntries(CLUES.map(c => [c.id, c]));
  const KEYS = CLUES.filter(c => c.key).map(c => c.id);
  /* ================= v13 복수 용의자 · 진술 · 증거 제시 · 시간표 =================
     진실(범인 서윤, 이유: 흔들리는 받침대 수리 + 1998년의 약속 공개)은 그대로다. 나리·민준·지호는 각자 불리해 보이는 정황과
     그것을 풀어 주는 정황을 함께 가진 '다른 가능성'이다. 증인(도윤·수아)의 말로 서로의 진술을 비교할 수 있다.
     어떤 대사·수첩 문구도 "정답/거짓말/범인"을 알려 주지 않는다. 판단은 플레이어가 최종 추리에서 한다. */
  // 정황 기록(보조 단서와 별개, 수첩 [증거] 탭에 함께 표시)
  const FACTS = [
    { id: 'r0', image: 'assets/clues/fact_r0.png', fact: true, title: '전시실 출입 기록부', place: '전시실 · 입구 기록부',
      desc: '오늘 아침\n08:55 방송부 민준 — 스피커 점검\n09:20 미술부 나리 — 진열장 리본 교체 · "별 이상 없음"\n09:45 1학년 지호 — 청소\n그 뒤로 적힌 이름은 없다.', found: '방명록 옆에 걸려 있었다. 누구나 펜으로 적을 수 있다.' },
    { id: 'r1', image: 'assets/clues/fact_r1.png', fact: true, title: '진열장 앞 물걸레 자국', place: '전시실 · 진열장 앞 바닥',
      desc: '진열장 바로 앞 바닥에 둥글게 닦인 물걸레 자국이 있다.\n진열장 유리 아래쪽 한 부분만 유난히 깨끗하다. 다른 곳은 아침 먼지가 그대로다.', found: '바닥을 살펴보다 발견했다. 자국은 이미 말라 있었다.' },
    { id: 'r2', image: 'assets/clues/fact_r2.png', fact: true, title: '큐시트의 두 가지 펜 글씨', place: '방송실 · 개막식 큐시트 원본',
      desc: '대부분 검은 펜인데, 10:05 "회장 인사 → 부회장" 줄만 파란 펜이다.\n10:06~10:09 칸에는 "음악(3분)"이라고 적혀 있다.', found: '민준의 허락을 받고 직접 보았다.' },
    { id: 'r3', image: 'assets/clues/fact_r3.png', fact: true, title: '잘린 남색 벨벳 롤', place: '미술실 · 천 선반',
      desc: '남색 벨벳 롤 하나만 한 폭이 반듯하게 잘려 짧아졌다.\n롤 옆에 "미술부" 이름표가 붙은 재단 가위가 놓여 있다.', found: '선반을 살펴보았다.' },
  ];
  FACTS.forEach(f => { CLUE[f.id] = f; });
  // 진술: who(말한 사람) · topic(비교 주제) · text(직접 한 말). 참·거짓 정보는 수첩에 나오지 않는다(최종 추리 판정에만 씀).
  const TOPICS = { where: '개막식(10:00~10:20) 동안 어디에?', key: '열쇠', exhibit: '오늘 아침 전시실', cloth: '남색 천·수리 재료', time: '개막식 중 있었던 일', star: '별의 상징', art: '미술실·보관함', motive: '개인 사정' };
  const STATEMENTS = {
    SY_alibi: { who: 'SY', topic: 'where', text: '개막식 내내 운동장 무대 옆에서 진행을 도왔어. 처음부터 끝까지.' },
    SY_key: { who: 'SY', topic: 'key', text: '진열장 열쇠는 어제 행사 준비가 끝난 뒤로 계속 보관함에 있었어.' },
    SY_star: { who: 'SY', topic: 'star', text: '별의 상징은 꼭 무대에 다시 올라가야 해.' },
    SY_rule: { who: 'SY', topic: 'key', text: '학생회 열쇠는 학생회 임원만 빌릴 수 있어. 1학년이나 다른 부원에겐 빌려주지 않아.' },
    SY_book: { who: 'SY', topic: 'star', text: '기록집은… 폐회식 진행을 준비하느라 읽은 거야.' },
    SY_admit: { who: 'SY', topic: 'where', text: '그 시간에 나는 운동장에 없었어. 이유는 폐회식 전까지 말할 수 없어.' },
    NR_alibi: { who: 'NR', topic: 'where', text: '개막식 땐 무대 위에서 현수막 끈을 묶고 있었어. 바람에 자꾸 풀려서 20분 내내.' },
    NR_cloth: { who: 'NR', topic: 'cloth', text: '무대 장식용 남색 벨벳, 아침 9시 반쯤 와 보니 누가 한 폭을 반듯하게 잘라 갔더라.' },
    NR_key: { who: 'NR', topic: 'key', text: '미술실 열쇠는 오늘 아침 서윤이가 빌려 갔어. 난 미술부 여분 열쇠로 드나들었고.' },
    NR_exhibit: { who: 'NR', topic: 'exhibit', text: '9시 20분에 진열장 리본 장식을 바꾸러 갔어. 그땐 별이 멀쩡해서 기록부에 "이상 없음"이라고 적었지.' },
    NR_putty: { who: 'NR', topic: 'cloth', text: '은색 퍼티는 금속 부품을 메울 때 써. 어제 서윤이가 쓰는 법을 물어봤어.' },
    NR_cab: { who: 'NR', topic: 'art', text: '그 보관함은 학생회에서 맡긴 물건이라 내 맘대로 못 열어. "폐회식 전까지만"이래.' },
    MJ_alibi: { who: 'MJ', topic: 'where', text: '개막식 내내 방송실에 있었어. 문은 잠가 뒀고, 나 말고는 아무도 없었어.' },
    MJ_cue: { who: 'MJ', topic: 'time', text: '10시 5분쯤 회장이 무전으로 "급한 일"이라며 자리를 떴어. 인사 순서를 부회장으로 바꿨지.' },
    MJ_music: { who: 'MJ', topic: 'where', text: '회장 인사가 빠진 3분 동안 음악을 틀어 두고 큐시트를 고쳤어. 그 펜이 파란 펜이고. 방송실 밖엔 안 나갔어.' },
    MJ_exhibit: { who: 'MJ', topic: 'exhibit', text: '아침 8시 55분에 전시실 스피커 점검하러 들어갔어. 별은 신경도 안 썼는데.' },
    MJ_gripe: { who: 'MJ', topic: 'motive', text: '솔직히 폐회식 순서가 자꾸 회장 마음대로 바뀌는 건 불만이야. 방송은 1초 단위인데.' },
    JH_saw: { who: 'JH', topic: 'time', text: '10시 10분쯤, 긴 머리 학생이 남색 천에 감싼 물건을 안고 미술실 쪽으로 걸어갔어요. 뒷모습만 봤어요.' },
    JH_alibi: { who: 'JH', topic: 'where', text: '개막식 내내 혼자 복도를 쓸었어요.' },
    JH_noexhibit: { who: 'JH', topic: 'exhibit', text: '전, 전시실엔 들어간 적 없어요.' },
    JH_admit: { who: 'JH', topic: 'exhibit', text: '9시 45분에… 별을 가까이서 보고 싶어서 전시실에 들어갔어요. 유리에 손자국을 내서 걸레로 닦고 나왔어요. 그때 별은 분명히 있었어요.' },
    JH_onair: { who: 'JH', topic: 'where', text: '방송실은 개막식 내내 ON AIR 불이 켜져 있었고, 문은 한 번도 안 열렸어요.' },
    DY_nr: { who: 'DY', topic: 'where', text: '개막식 땐 무대 맨 앞줄에 있었어. 나리가 현수막 끈 묶느라 계속 무대 위에 있었고, 내가 끈도 잡아 줬어.' },
    DY_sy: { who: 'DY', topic: 'where', text: '서윤이는 처음엔 무대 옆에 있었는데… 인사 순서 때쯤엔 안 보였어.' },
    SA_music: { who: 'SA', topic: 'time', text: '개막식 방송은 끊기지 않았어. 중간에 음악만 3분쯤 나왔고, 회장 대신 부회장이 인사했어.' },
  };
  const SUSPECTS = ['SY', 'NR', 'MJ', 'JH'], WITNESSES = ['DY', 'SA'];
  const said = id => !!(G.state.says && G.state.says[id]);
  const say = id => ({ say: id });
  // 시간표: 증거·진술로 확인된 사실만(출처와 함께). 순서는 시각 순.
  const TIMELINE = [
    { t: '전날', e: '이안과 하린이 별을 진열장에 넣고, 이정민 선생님이 잠금(16:50 이후)', src: 'eve', if: () => flag('introDone') && isNew() },
    { t: '08:40', e: '1998년 축제 기록집이 도서관에 반납됨(대출자: 한서윤)', src: 'x3', if: () => has('x3') },
    { t: '08:55', e: '민준이 전시실 출입(스피커 점검)', src: 'r0', if: () => has('r0') },
    { t: '아침', e: '미술실 열쇠를 서윤이 빌려 감', src: 'NR_key', if: () => said('NR_key') },
    { t: '09:20', e: '나리가 전시실 출입(리본 교체) · "별 이상 없음"', src: 'r0', if: () => has('r0') },
    { t: '09:30쯤', e: '나리가 남색 벨벳 롤이 한 폭 잘린 것을 봄', src: 'NR_cloth', if: () => said('NR_cloth') },
    { t: '09:45', e: '지호가 전시실 출입(청소)', src: 'r0', if: () => has('r0') },
    { t: '09:45', e: '지호: 그때 별은 진열장 안에 있었다', src: 'JH_admit', if: () => said('JH_admit') },
    { t: '10:00', e: '개막식 시작 — 전교생 운동장 집합', src: 'c3', if: () => has('c3') },
    { t: '10:05', e: '"회장 인사"가 "부회장 인사"로 바뀜(큐시트)', src: 'c3', if: () => has('c3') },
    { t: '10:05', e: '진열장 열쇠 대여 — 대여자 칸: 한서윤', src: 'c2', if: () => has('c2') },
    { t: '10:06~10:09', e: '방송에 음악만 3분 나감', src: 'r2', if: () => has('r2') || said('SA_music') },
    { t: '10:10쯤', e: '긴 머리 학생이 남색 천 보따리를 안고 미술실 쪽으로(지호 목격)', src: 'c4', if: () => has('c4') },
    { t: '10:20', e: '개막식 끝', src: 'c3', if: () => has('c3') },
    { t: '10:32', e: '진열장 열쇠 반납', src: 'c2', if: () => has('c2') },
    { t: '오전', e: '별의 상징이 사라졌다는 안내 방송', src: 'board', if: () => flag('introDone') && !isNew() },
    { t: '10:45쯤', e: '이정민 선생님이 진열장이 빈 것을 발견', src: 'meet', if: () => flag('introDone') && isNew() },
    { t: '10:50', e: '학생회 긴급 소집 방송', src: 'pa', if: () => flag('introDone') && isNew() },
    { t: '17:00', e: '폐회식 — 별의 상징 공개 예정 · "+ 특별 순서(회장) — 오래된 약속?"', src: 'x4', if: () => has('x4') },
  ];
  // 증거를 보여 줬을 때의 반응(인물의 성격대로, 판정 없음). 반응 뒤 다른 증거를 더 보여 주거나 대화를 끝낼 수 있다.
  const more = who => ({ c: [{ t: '다른 증거도 보여 준다', s: [{ fn: () => G.pickEvidence(who) }] }, { t: '대화를 끝낸다', s: [] }] });
  const syAdmit = () => [
    ['SY', '……', 'sad'],
    ['SY', '…민준이 큐시트를 보여 줬구나. 기록부까지 봤으면 더 숨길 수도 없겠네.', 'sad'],
    ['SY', '맞아. 그 시간에 나는 운동장에 없었어.', 'sad'],
    ['SY', '하지만… 지금은 이유를 말할 수 없어. 폐회식 전까지만 기다려 줘.', 'worry'],
    { clue: 'c8' }, say('SY_admit'),
    ['B', '(서윤이… 뭔가를 지키려는 얼굴이야. 아니면 숨기려는 걸까?)', 'worry'],
    ['A', '(아직 어느 쪽인지 단정할 수는 없어.)'],
  ];
  const PRESENT = {
    SY: {
      c2: () => [['A', '오늘 10시 5분, 진열장 열쇠 대여자 칸에 네 이름이 적혀 있었어.'], ['SY', '……!', 'surprise'], ['SY', '기록부는 책상 위에 펼쳐져 있어. 누가 내 이름을 대신 적었을 수도 있잖아.', 'worry'], { fn: () => setF('syShownKey') }, ...(flag('syShownCue') && !has('c8') ? syAdmit() : [])],
      c3: () => [['A', '10시 5분에 회장 인사 순서가 부회장으로 바뀌었다고 들었어. 큐시트에도 그렇게 적혀 있고.'], ['SY', '…행사 중에 확인할 일이 있어서 잠깐 무대 뒤로 갔던 것뿐이야.', 'worry'], { fn: () => setF('syShownCue') }, ...(flag('syShownKey') && !has('c8') ? syAdmit() : [])],
      c4: [['SY', '긴 머리 학생은 이 학교에 수백 명이야.', 'serious']],
      c6: [['SY', '"S.Y."… 그 이니셜인 학생이 나 하나뿐일까?', 'serious']],
      x3: [['SY', '…', 'worry'], say('SY_book'), ['SY', '기록집은… 폐회식 진행을 준비하느라 읽은 거야.', 'normal']],
      c5: [['SY', '미술실 재료는 미술부가 관리해. 나리한테 물어보는 게 빠를 거야.', 'normal']], r3: [['SY', '미술실 재료는 미술부가 관리해. 나리한테 물어보는 게 빠를 거야.', 'normal']],
      r0: [['SY', '아침에 전시실에 들른 사람이 셋이나 있네. 그중에 내 이름은 없지?', 'normal']],
      c1: [['SY', '열쇠로 열었다면… 학생회 열쇠겠지. 그건 나도 알아.', 'serious'], say('SY_rule'), ['SY', '학생회 열쇠는 임원만 빌릴 수 있어. 1학년이나 다른 부원에겐 빌려주지 않아.', 'normal']],
      x4: [['SY', '폐회식 순서는 학생회가 정해. 그 이상은… 아직 말 못 해.', 'worry']],
      c7: [['SY', '(잠시 말이 없다)', 'sad'], ['SY', '…오래된 이야기네.', 'sad']],
      r2: [['SY', '민준이는 기록에 철저하지. 파란 펜까지 적어 둔 거 보면.', 'normal']],
      r1: [['SY', '걸레 자국? …청소 당번이 닦았겠지.', 'normal']],
      x1: [['SY', '받침대까지… 그래, 둘은 한 쌍이니까.', 'worry']],
    },
    NR: {
      c5: [['NR', '잠깐, 그걸 보고 나라고 생각한 거야?', 'surprise'], ['NR', '그런 재료는 미술실에도 롤로 잔뜩 있어. 그것만으로는 모르지.', 'worry'], say('NR_putty'), ['NR', '퍼티는 금속 부품을 메울 때 써. …아, 어제 서윤이가 쓰는 법을 물어보긴 했다.', 'normal']],
      r3: [['NR', '그 가위는 미술부 공용이야. 미술실 열쇠만 있으면 누구든 쓸 수 있어.', 'serious'], say('NR_key'), ['NR', '근데 오늘 아침 미술실 열쇠는 서윤이가 빌려 갔어. 난 여분 열쇠로 드나들었고.', 'normal']],
      c4: [['NR', '긴 머리? 보다시피 난 단발인데~', 'smile'], say('NR_alibi'), ['NR', '그 시간엔 무대 위에서 현수막 끈 묶고 있었어. 바람에 자꾸 풀려서 20분 내내. 도윤이한테 물어봐.', 'normal']],
      x2: [['NR', '미술실 앞 실오라기? 하루에도 몇 번씩 천을 옮기는 길이야.', 'normal'], ['NR', '그게 언제부터 거기 있었는지는 확인해 봤어?', 'serious']],
      r0: [['NR', '맞아, 9시 20분에 리본 바꾸러 갔었지.', 'normal'], say('NR_exhibit'), ['NR', '그땐 별이 멀쩡해서 "이상 없음"이라고 적었어. …그게 마지막으로 본 거야.', 'worry']],
      c6: [['NR', '작업 일지는 미술실에 오는 사람 누구나 적어. 이니셜만으론 몰라.', 'normal'], ['NR', '…그래도 이 글씨, 어디서 본 것 같긴 한데.', 'worry']],
      c2: [['NR', '진열장 열쇠? 그건 학생회 소관이야. 난 만져 본 적도 없어.', 'normal']],
      c3: [['NR', '회장 인사가 바뀐 건 나도 무대에서 들었어. 다들 웅성거렸지.', 'normal']],
      c1: [['NR', '흠집이 없다고? 그럼 진짜 열쇠로 열었다는 거네.', 'surprise']],
      c7: [['NR', '1998년이라… 그 별, 원래 다 같이 만든 거였구나.', 'normal']],
    },
    MJ: {
      r2: [['MJ', '펜 색까지 봤어? 탐정 맞네.', 'serious'], say('MJ_music'), ['MJ', '변경은 무전 받고 바로 적었어. 검은 펜이 그때 막 떨어졌거든. 음악 3분 동안 부회장 원고 고치느라 바빴고.', 'normal'], ['MJ', '방송실 밖엔 안 나갔어. 못 믿겠으면 복도에 있던 애한테 물어봐.', 'serious']],
      c4: [['MJ', '난 방송실 밖으로 안 나갔어. ON AIR 불 켜져 있었잖아.', 'serious'], ['MJ', '복도에 1학년이 있었다며? 그 애가 봤겠지.', 'normal']],
      r0: [['MJ', '8시 55분, 스피커 점검. 내가 적은 거 맞아.', 'normal'], say('MJ_exhibit'), ['MJ', '별은 신경도 안 썼어. 스피커 잡음 때문에 정신없었거든.', 'normal']],
      c2: [['MJ', '열쇠 대여는 학생회 소관이야. 난 방송실 열쇠만 들고 다녀.', 'normal']],
      x4: [['MJ', '특별 순서? 나한텐 아직 큐시트도 안 왔어.', 'serious'], say('MJ_gripe'), ['MJ', '솔직히 폐회식 순서가 자꾸 회장 마음대로 바뀌는 건 불만이야. 방송은 1초 단위인데.', 'serious']],
      c3: [['MJ', '그건 내가 준 거잖아. 기록은 정확해.', 'normal']],
      c5: [['MJ', '미술실 일은 몰라. 난 하루 종일 기계랑 있었어.', 'normal']], r3: [['MJ', '미술실 일은 몰라. 난 하루 종일 기계랑 있었어.', 'normal']],
      r1: [['MJ', '걸레질? 난 걸레 든 적 없어. 손에 기름때만 있지.', 'normal']],
    },
    JH: {
      r0: () => [['JH', '그, 그건…', 'surprise'], { fn: () => setF('jhShownLog') }, ...(flag('jhShownMop') ? jhAdmit() : [['JH', '청소하느라 문 앞까지만 갔던 거예요. 정말이에요…', 'worry']])],
      r1: () => [['JH', '…!', 'surprise'], { fn: () => setF('jhShownMop') }, ...(flag('jhShownLog') ? jhAdmit() : [['JH', '그, 그건 원래 아침마다 닦는 거예요…', 'worry']])],
      c4: [['JH', '네, 제가 본 거예요. 긴 머리였고… 아기 안듯이 조심조심 들고 있었어요.', 'normal']],
      c2: [['JH', '열쇠요? 1학년은 학생회 열쇠를 빌릴 수 없어요. 전 이름도 못 적어요.', 'worry']],
      r2: [['JH', '음악 나올 때요? 그때도 복도에 있었는데… 방송실 문은 안 열렸어요.', 'normal'], say('JH_onair'), ['JH', 'ON AIR 불이 개막식 내내 켜져 있었어요.', 'normal']],
      c5: [['JH', '미술실엔 안 들어가 봤어요. 보따리가 그쪽으로 간 것만 봤어요.', 'normal']],
      x2: [['JH', '그 실… 제가 쓸 때는 없었던 것 같아요. 아마 10시 지나서 생겼을 거예요.', 'normal']],
    },
  };
  const jhAdmit = () => [
    ['JH', '…죄송해요. 거짓말했어요.', 'sad'],
    ['JH', '9시 45분에 청소하다가… 별을 가까이서 보고 싶어서 전시실에 들어갔어요.', 'sad'],
    ['JH', '유리에 손자국을 내 버려서, 무서워서 걸레로 닦고 나왔어요. 그때 별은 분명히 진열장 안에 있었어요.', 'worry'],
    say('JH_admit'),
    ['B', '(그럼 9시 45분까지는 별이 있었다는 거네.)', 'normal'],
  ];
  function react(who, id) {
    setF('shown_' + who + '_' + id);
    const r = PRESENT[who] && PRESENT[who][id];
    const base = typeof r === 'function' ? r() : (r || [[who, { SY: '그게 나와 무슨 상관이니?', NR: '음~ 그게 나랑 무슨 상관인데?', MJ: '그건 내 분야가 아니야.', JH: '저, 저는 잘 모르겠어요…', DY: '음, 그건 처음 보는데?', SA: '그게 뭔데? 나도 궁금하다.' }[who] || '…잘 모르겠어.', 'normal']]);
    return [...base, more(who)];
  }
  const presentChoice = who => ({ t: '증거를 보여 준다', if: () => flag('introDone') && CLUES.concat(FACTS).some(c => has(c.id)), s: [{ fn: () => G.pickEvidence(who) }] });

  /* ---------------- 맵 ---------------- */
  function grid(w, h, f) { return Array.from({ length: h }, () => Array(w).fill(f)); }
  function fill(g, x, y, w, h, c) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (g[j] && g[j][i] !== undefined) g[j][i] = c; }
  function room(w, h) { const g = grid(w, h, 'f'); fill(g, 0, 0, w, 1, 'T'); fill(g, 0, 1, w, 2, 'w'); fill(g, 0, 3, w, 1, 'W'); fill(g, 0, 4, w, 1, 'B'); fill(g, 0, h - 1, w, 1, 'K'); fill(g, 0, 0, 1, h, 'X'); fill(g, w - 1, 0, 1, h, 'X'); return g; }
  const exitTo = (to, sx, sy, dir) => ({ id: 'door_' + to, kind: 'door', name: '본관 복도로 나가기', to, spawn: [sx, sy, dir] });

  const MAPS = {
    playground: {
      name: '학교 축제 운동장', w: 36, h: 22,
      theme: {}, particles: 'leaves',
      build() { const g = grid(36, 22, 'g'); fill(g, 2, 7, 32, 13, 'p'); fill(g, 15, 5, 6, 2, 'p'); fill(g, 0, 21, 36, 1, 'h'); fill(g, 0, 0, 1, 22, 'h'); fill(g, 35, 0, 1, 22, 'h'); return g; },
      blocks: [[1, 0, 5, 6.6], [30, 0, 5, 6.6], [2.8, 11.2, 2.85, 1.35], [7.15, 11.2, 2.75, 1.35], [31.25, 17.5, 0.35, 1.4], [29.8, 14.9, 1.9, 2.6]],
      props: (ev) => [
        { p: 'facade', x: 6, y: 0, w: 24, h: 7, layer: 'floor', col: [6, 0, 24, 6.55], label: { t: '학교 축제', x: 18, y: 1.97, size: 18, color: '#c74a6a' } },
        { p: 'tree', x: 0, y: -1.4, w: 3, h: 4, o: { leaf: 'orange' } }, { p: 'tree', x: 2.6, y: 0.1, w: 3, h: 4, o: { leaf: 'red' } }, { p: 'tree', x: 0.4, y: 2.6, w: 3, h: 4, o: { leaf: 'yellow' } }, { p: 'tree', x: 3, y: 3.2, w: 3, h: 4, o: { leaf: 'green' } },
        { p: 'tree', x: 30.2, y: -1.3, w: 3, h: 4, o: { leaf: 'red' } }, { p: 'tree', x: 32.8, y: 0.3, w: 3, h: 4, o: { leaf: 'orange' } }, { p: 'tree', x: 30.6, y: 2.9, w: 3, h: 4, o: { leaf: 'green' } }, { p: 'tree', x: 33, y: 3.3, w: 3, h: 4, o: { leaf: 'yellow' } },
        { p: 'tree', x: -0.6, y: 8.2, w: 3, h: 4, o: { leaf: 'orange' }, col: [0.5, 11.5, 0.8, 0.6] }, { p: 'tree', x: -0.6, y: 13.4, w: 3, h: 4, o: { leaf: 'red' }, col: [0.5, 16.7, 0.8, 0.6] },
        { p: 'tree', x: 33.4, y: 8.6, w: 3, h: 4, o: { leaf: 'yellow' }, col: [34.5, 11.9, 0.8, 0.6] }, { p: 'tree', x: 33.4, y: 14.8, w: 3, h: 4, o: { leaf: 'green' }, col: [34.5, 18.1, 0.8, 0.6] },
        { p: 'tree', x: -0.4, y: 17.6, w: 3, h: 4, o: { leaf: 'yellow' } }, { p: 'tree', x: 33.2, y: 17.8, w: 3, h: 4, o: { leaf: 'orange' } },
        // v12: 실제로 들어갈 수 있는 부스(체험 부스 = 가운데 입구, 분식 부스 = 오른쪽 옆 입구). 몸체·카운터 충돌은 col + blocks, 입구에는 충돌 없음
        { p: 'booth', x: 2.4, y: 6.3, w: 8, h: 6.5, o: { kind: 'craft', awn: '#3b6fd8' }, col: [2.6, 8.9, 7.6, 2.3], label: { t: '별 키링 체험 부스', x: 6.4, y: 8.58, size: 9, color: '#3a3a6a' }, inter: { id: 'pg_booth1', kind: 'door', name: '체험 부스 들어가기', to: 'booth_craft', spawn: [12, 12.3, 3], rect: [5.7, 11.9, 1.4, 0.6] } },
        { p: 'booth', x: 23.6, y: 12.6, w: 8, h: 6.5, o: { kind: 'food', awn: '#d8434f' }, col: [23.7, 14.9, 6.1, 4.0], label: { t: '분식 부스', x: 27.6, y: 13.26, size: 10, color: '#fff4dc' }, inter: { id: 'pg_booth2', kind: 'door', name: '분식 부스 들어가기', to: 'booth_food', spawn: [13, 12.3, 3], rect: [29.9, 18.2, 1.3, 0.6] } },
        { p: 'board', x: 23, y: 7.3, w: 5, h: 3.25, col: [23.4, 9.8, 4.2, 0.75], inter: { id: 'pg_board', kind: 'look', name: '축제 안내판' } },
        // v12: 축제 무대(트러스·조명·스피커·현수막·계단) 11×7칸
        { p: 'stage', x: 2.5, y: 13.4, w: 11, h: 7, o: { trophy: ev && G.state.flags.trophyBack }, col: [2.5, 14.4, 11, 5.6], label: { t: '가을 축제', x: 8, y: 15.06, size: 10, color: '#ffe9a8' }, inter: { id: 'pg_stage', kind: 'look', name: '축제 무대', rect: [3, 20.0, 10, 0.4] } },
        { p: 'chalk', x: 14.2, y: 17.4, w: 1.5, h: 2, col: [14.3, 18.8, 1.3, 0.6], inter: { id: 'pg_chalk', kind: 'look', name: '입간판' } },
        { p: 'bench', x: 16.4, y: 17.2, w: 3, h: 1.5, col: [16.5, 17.4, 2.8, 1.2], inter: { id: 'pg_stageseat', kind: 'look', name: '무대 관람석' } }, { p: 'bench', x: 16.4, y: 19.3, w: 3, h: 1.5, col: [16.5, 19.5, 2.8, 1.2] },
        { p: 'lamp', x: 13.4, y: 7.6, w: 1, h: 3.5, col: [13.6, 10.7, 0.6, 0.4] }, { p: 'lamp', x: 22, y: 7.6, w: 1, h: 3.5, col: [22.2, 10.7, 0.6, 0.4] }, { p: 'lamp', x: 21.6, y: 15.4, w: 1, h: 3.5, col: [21.8, 18.5, 0.6, 0.4] },
        { p: 'bench', x: 29.4, y: 9.6, w: 3, h: 1.5, col: [29.5, 9.8, 2.8, 1.2] },
        { p: 'planter', x: 13.6, y: 5.6, w: 2, h: 1.5, col: [13.6, 5.8, 2, 1.3] }, { p: 'planter', x: 20.4, y: 5.6, w: 2, h: 1.5, col: [20.4, 5.8, 2, 1.3] },
        { p: 'balloons', x: 10.8, y: 10.4, w: 1, h: 2.2 }, { p: 'balloons', x: 22.6, y: 12.4, w: 1, h: 2.2 },
        { p: 'bush', x: 2, y: 19.2, w: 2, h: 1.5, o: { leaf: 'green' } }, { p: 'bush', x: 16, y: 19.4, w: 2, h: 1.5, o: { leaf: 'orange' } }, { p: 'bush', x: 30, y: 19.3, w: 2, h: 1.5, o: { leaf: 'green' } },
        { id: 'pg_door', inter: { id: 'pg_door', kind: 'door', name: '본관 입구', to: 'hallway', spawn: [21, 12.1, 3], rect: [16.4, 6.2, 3.2, 0.5] } },
      ],
      npcs: [
        { id: 'DY', x: 20.4, y: 20.6, dir: 2 },
        { id: 'VS', x: 20.0, y: 12.2, dir: 2 }, { id: 'VS2', x: 21.4, y: 12.6, dir: 1 },
        { id: 'C2', x: 3.3, y: 22.4, dir: 0 }, { id: 'C3', x: 38.6, y: 17.0, dir: 0 }, { id: 'C5', x: 15.0, y: 23.6, dir: 0 },
      ],
      lights: { day: { amb: '#fff6ee', list: [] }, eve: { amb: '#8a74a8', list: [[13.9, 8.3, 70, '#ffd88a'], [22.5, 8.3, 70, '#ffd88a'], [22.1, 16, 70, '#ffd88a'], [8, 17, 130, '#ffcf80'], [18, 6, 90, '#ffe0a0'], [6.4, 10.4, 70, '#ffd0a0'], [26.5, 16.2, 80, '#ffc070'], [8, 15.2, 50, '#fff0c0']] } },
    },
    hallway: {
      name: '본관 복도', w: 42, h: 15, theme: { floor: 'hall', wall: '#ece0c8', wallDark: '#4e4266', wains: '#8a6a52', base: '#3e302c', wallStripe: true },
      build() { const g = room(42, 15); fill(g, 0, 13, 42, 1, 'K'); fill(g, 0, 14, 42, 1, 'X'); fill(g, 0, 0, 1, 15, 'X'); fill(g, 41, 0, 1, 15, 'X'); return g; },
      props: () => [
        { p: 'windowWall', x: 1.3, y: 0.9, w: 3, h: 2, layer: 'wall' },
        { p: 'door', x: 5, y: 1.9, w: 2, h: 3, o: { col: '#7a5a8a' }, layer: 'wall', label: { t: '전시실', x: 6, y: 1.45, plate: '#3a2a4a' }, inter: { id: 'door_exhibit', kind: 'door', name: '전시실', to: 'exhibit', spawn: [14, 13.6, 3], rect: [5, 4.6, 2, 0.5] } },
        { p: 'lockers', x: 7.5, y: 2.4, w: 3, h: 2.5, layer: 'wall', inter: { id: 'h_lockers', kind: 'look', name: '사물함', rect: [7.5, 4.6, 3, 0.5] } },
        { p: 'door', x: 11, y: 1.9, w: 2, h: 3, o: { col: '#5a5a6a', onair: true }, layer: 'wall', label: { t: '방송실', x: 12, y: 1.45, plate: '#3a2a2a' }, inter: { id: 'h_broadcast', kind: 'look', name: '방송실', rect: [11, 4.6, 2, 0.5] } },
        { p: 'poster', x: 13.6, y: 1.6, w: 1, h: 1.4, o: { col: '#f08bb0', star: true }, layer: 'wall' },
        { p: 'door', x: 15, y: 1.9, w: 2, h: 3, o: { col: '#9a6a48' }, layer: 'wall', label: { t: '학생회실', x: 16, y: 1.45, plate: '#2c3566' }, inter: { id: 'door_council', kind: 'door', name: '학생회실', to: 'council', spawn: [14, 13.6, 3], rect: [15, 4.6, 2, 0.5] } },
        { p: 'schedule', x: 18.4, y: 1.3, w: 4, h: 2.25, layer: 'wall', label: { t: '축제 일정표', x: 20.4, y: 1.05, plate: '#5a3a26', size: 10 }, inter: { id: 'h_schedule', kind: 'look', name: '축제 일정표', rect: [18.4, 4.6, 4, 0.5] } },
        { p: 'windowWall', x: 23.2, y: 0.9, w: 3, h: 2, layer: 'wall' },
        { p: 'door', x: 27, y: 1.9, w: 2, h: 3, o: { col: '#4a8a6a' }, layer: 'wall', label: { t: '미술실', x: 28, y: 1.45, plate: '#2a4a3a' }, inter: { id: 'door_art', kind: 'door', name: '미술실', to: 'art', spawn: [14, 13.6, 3], rect: [27, 4.6, 2, 0.5] } },
        { p: 'poster', x: 29.7, y: 1.6, w: 1, h: 1.4, o: { col: '#5ab0e0' }, layer: 'wall' },
        { p: 'extinguisher', x: 30.9, y: 3.2, w: 0.5, h: 1, layer: 'wall' },
        { p: 'lockers', x: 31.8, y: 2.4, w: 3, h: 2.5, layer: 'wall' },
        { p: 'door', x: 35.4, y: 1.9, w: 2, h: 3, o: { col: '#8a5a3a' }, layer: 'wall', label: { t: '도서관', x: 36.4, y: 1.45, plate: '#4a2e1e' }, inter: { id: 'door_library', kind: 'door', name: '도서관', to: 'library', spawn: [14, 13.6, 3], rect: [35.4, 4.6, 2, 0.5] } },
        { p: 'windowWall', x: 37.9, y: 0.9, w: 3, h: 2, layer: 'wall' },
        { p: 'plant', x: 3.1, y: 4.6, w: 1, h: 2, col: [3.2, 6.1, 0.8, 0.5] }, { p: 'plant', x: 39.4, y: 4.6, w: 1, h: 2, col: [39.5, 6.1, 0.8, 0.5] },
        { p: 'bins', x: 13.4, y: 5, w: 1.5, h: 1.5, col: [13.4, 5.6, 1.5, 0.9] },
        { p: 'bench', x: 23.6, y: 5.0, w: 3, h: 1.5, col: [23.7, 5.2, 2.8, 1.2] },
        { p: 'thread', x: 28.6, y: 6.1, w: 1, h: 1, layer: 'floor', inter: { id: 'h_thread', kind: 'look', name: '바닥의 흔적', clue: 'x2', rect: [28.6, 6.2, 1, 0.8] } },
        { p: 'exitDoor', x: 19.5, y: 13, w: 3, h: 1, layer: 'wall', inter: { id: 'h_exit', kind: 'door', name: '운동장으로 나가기', to: 'playground', spawn: [18, 7.7, 0], rect: [19.5, 12.6, 3, 0.4] } },
      ],
      npcs: [{ id: 'MJ', x: 12, y: 6.0, dir: 0 }, { id: 'JH', x: 31.6, y: 8.8, dir: 1 }],
      lights: { amb: '#f2eef8', list: [[2.8, 3, 70, '#fff4d0'], [24.7, 3, 70, '#fff4d0'], [39.4, 3, 70, '#fff4d0'], [21, 12.5, 80, '#fff0c0']] },
    },
    exhibit: {
      name: '전시실', w: 28, h: 16, theme: { floor: 'carpet', runner: [12, 15], wall: '#3a3a6a', wallDark: '#1e1a3a', wains: '#2a2a52', base: '#141030' }, particles: 'sparkle',
      build() { return room(28, 16); },
      props: () => [
        { p: 'frame', x: 2.5, y: 1.1, w: 2.5, h: 1.8, o: { col: '#c8b08a', people: true }, layer: 'wall', inter: { id: 'ex_photo', kind: 'look', name: '오래된 사진', rect: [2.5, 4.6, 2.5, 0.5] } },
        { p: 'frame', x: 6, y: 1.2, w: 2, h: 1.6, o: { col: '#8aa0b8' }, layer: 'wall' },
        { p: 'poster', x: 10.5, y: 0.8, w: 7, h: 1.3, o: { col: '#6e2230' }, layer: 'wall', label: { t: '별의 상징 특별전', x: 14, y: 1.47, size: 12, color: '#ffe9a8' } },
        { p: 'spot', x: 11.2, y: 2.4, w: 1, h: 0.5, layer: 'wall' }, { p: 'spot', x: 16.2, y: 2.4, w: 1, h: 0.5, layer: 'wall' },
        { p: 'frame', x: 20, y: 1.2, w: 2, h: 1.6, o: { col: '#b89aa0' }, layer: 'wall' },
        { p: 'frame', x: 23, y: 1.1, w: 2.5, h: 1.8, o: { col: '#a8b890' }, layer: 'wall' },
        { p: 'glassCase', x: 12, y: 6.4, w: 4, h: 3.5, o: { empty: true }, col: [12.3, 8.2, 3.4, 1.6], inter: { id: 'ex_case', kind: 'look', name: '유리 진열장', clue: 'c1' } },
        { p: 'infoStand', x: 16.8, y: 8.1, w: 1.25, h: 1.75, col: [16.9, 9.4, 1, 0.4], inter: { id: 'ex_info', kind: 'look', name: '전시 안내문', clue: 'x1' } },
        { p: 'post', x: 10.6, y: 6.5, w: 0.5, h: 1.25, col: [10.6, 7.4, 0.5, 0.35] }, { p: 'post', x: 10.6, y: 9.2, w: 0.5, h: 1.25, col: [10.6, 10.1, 0.5, 0.35] },
        { p: 'post', x: 18.6, y: 6.5, w: 0.5, h: 1.25, col: [18.6, 7.4, 0.5, 0.35] }, { p: 'post', x: 18.6, y: 9.2, w: 0.5, h: 1.25, col: [18.6, 10.1, 0.5, 0.35] },
        { p: 'displayCase', x: 2, y: 5.4, w: 3, h: 3, o: { kind: 'trophy' }, col: [2.1, 6.7, 2.8, 1.6], inter: { id: 'ex_d1', kind: 'look', name: '트로피 진열대' } },
        { p: 'displayCase', x: 2, y: 9.8, w: 3, h: 3, o: { kind: 'medal' }, col: [2.1, 11.1, 2.8, 1.6], inter: { id: 'ex_d2', kind: 'look', name: '메달 진열대' } },
        { p: 'displayCase', x: 23, y: 5.4, w: 3, h: 3, o: { kind: 'book' }, col: [23.1, 6.7, 2.8, 1.6], inter: { id: 'ex_d3', kind: 'look', name: '기념 앨범 진열대' } },
        { p: 'displayCase', x: 23, y: 9.8, w: 3, h: 3, o: { kind: 'trophy' }, col: [23.1, 11.1, 2.8, 1.6] },
        { p: 'exitDoor', x: 12.5, y: 15, w: 3, h: 1, layer: 'wall', inter: exitTo('hallway', 6, 5.95, 0) },
      ],
      npcs: [],
      lights: { amb: '#6e6aa0', list: [[14, 7.6, 110, '#fff0c0'], [3.5, 7, 60, '#c0d0ff'], [3.5, 11.3, 60, '#c0d0ff'], [24.5, 7, 60, '#c0d0ff'], [24.5, 11.3, 60, '#c0d0ff'], [14, 14.5, 70, '#a0a0d0'], [11.7, 3.5, 50, '#fff4c0'], [16.7, 3.5, 50, '#fff4c0']] },
    },
    council: {
      name: '학생회실', w: 28, h: 16, theme: { floor: 'wood', wall: '#e7d7b8', wallDark: '#6a5040', wains: '#9a6a46', base: '#4a3020' },
      build() { return room(28, 16); },
      props: () => [
        { p: 'windowIn', x: 2.4, y: 0.8, w: 3, h: 2.25, layer: 'wall' }, { p: 'windowIn', x: 5.9, y: 0.8, w: 3, h: 2.25, layer: 'wall' },
        { p: 'whiteboard', x: 9.6, y: 0.9, w: 6, h: 2.5, layer: 'wall', inter: { id: 'co_board', kind: 'look', name: '행사 일정표(화이트보드)', clue: 'x4', rect: [9.6, 4.6, 6, 0.5] } },
        { p: 'flag', x: 16.2, y: 0.9, w: 1, h: 2.5, layer: 'wall' },
        { p: 'keyBox', x: 18, y: 1.4, w: 1.5, h: 1.75, layer: 'wall', inter: { id: 'co_keybox', kind: 'look', name: '열쇠 보관함', rect: [17.8, 4.6, 2, 0.5] } },
        { p: 'trophyShelf', x: 23.4, y: 0.9, w: 3, h: 2.5, layer: 'wall', inter: { id: 'co_shelf', kind: 'look', name: '상장 선반', rect: [23.4, 4.6, 3, 0.5] } },
        { p: 'chair', x: 9.4, y: 7, w: 1, h: 1.3, o: { back: true }, col: [9.4, 7.6, 1, 0.6] }, { p: 'chair', x: 12, y: 7, w: 1, h: 1.3, o: { back: true }, col: [12, 7.6, 1, 0.6] }, { p: 'chair', x: 14.6, y: 7, w: 1, h: 1.3, o: { back: true }, col: [14.6, 7.6, 1, 0.6] },
        { p: 'table', x: 8, y: 8, w: 10, h: 2.5, o: { papers: 5 }, col: [8, 8.1, 10, 1.7], inter: { id: 'co_table', kind: 'look', name: '회의 테이블' } },
        { p: 'chair', x: 10.6, y: 10.4, w: 1, h: 1.3, col: [10.6, 10.9, 1, 0.5] }, { p: 'chair', x: 13.4, y: 10.4, w: 1, h: 1.3, col: [13.4, 10.9, 1, 0.5] },
        { p: 'desk', x: 20, y: 7, w: 4, h: 2.25, o: { clip: true, lamp: true }, col: [20, 7.5, 4, 1.6], inter: { id: 'co_log', kind: 'look', name: '열쇠 대여 기록부', clue: 'c2' } },
        { p: 'cabinet', x: 25, y: 4.8, w: 1.5, h: 2.5, col: [25, 6.4, 1.5, 0.8] },
        { p: 'sofa', x: 2, y: 11.6, w: 4, h: 2, col: [2, 11.9, 4, 1.6] },
        { p: 'plant', x: 1.2, y: 4.7, w: 1, h: 2, col: [1.3, 6.2, 0.8, 0.5] }, { p: 'plant', x: 25.6, y: 12, w: 1, h: 2, col: [25.7, 13.5, 0.8, 0.5] },
        { p: 'exitDoor', x: 12.5, y: 15, w: 3, h: 1, layer: 'wall', inter: exitTo('hallway', 16, 5.95, 0) },
      ],
      npcs: [{ id: 'SY', x: 6.4, y: 7.4, dir: 0 }],
      lights: { amb: '#f4e6d4', list: [[3.9, 3.5, 90, '#fff8e0'], [7.4, 3.5, 90, '#fff8e0'], [22.6, 7.2, 50, '#ffe8a0']] },
    },
    art: {
      name: '미술실', w: 28, h: 16, theme: { floor: 'concrete', wall: '#dfe6e0', wallDark: '#4a5a5a', wains: '#9aa8a0', base: '#3a4444' },
      build() { return room(28, 16); },
      props: (ev) => [
        { p: 'fabricShelf', x: 1.6, y: 0.9, w: 4, h: 2.75, layer: 'wall', inter: { id: 'ar_shelf', kind: 'look', name: '천 보관 선반', rect: [1.6, 4.6, 4, 0.5] } },
        { p: 'poster', x: 6.6, y: 1.2, w: 1.5, h: 1.6, o: { col: '#f3c23b' }, layer: 'wall' }, { p: 'poster', x: 8.6, y: 1.4, w: 1.5, h: 1.6, o: { col: '#5ab0e0', star: true }, layer: 'wall' },
        { p: 'windowIn', x: 11, y: 0.8, w: 3, h: 2.25, layer: 'wall' }, { p: 'windowIn', x: 15, y: 0.8, w: 3, h: 2.25, layer: 'wall' },
        { p: 'poster', x: 19.2, y: 1.2, w: 1.5, h: 1.6, o: { col: '#e8434f' }, layer: 'wall' },
        { id: 'cab', p: 'artCabinet', x: 22.3, y: 1.9, w: 4, h: 3.5, o: { open: G.state.flags.cabOpen }, col: [22.3, 4.6, 4, 0.8], inter: { id: 'ar_cab', kind: 'look', name: '잠긴 보관함' } },
        { p: 'easel', x: 2.8, y: 5.6, w: 2, h: 3, o: { cols: ['#5aa0e8', '#f3c23b', '#4bb36b'] }, col: [3, 7.9, 1.6, 0.6], inter: { id: 'ar_easel', kind: 'look', name: '이젤' } },
        { p: 'easel', x: 5.4, y: 9.4, w: 2, h: 3, o: { cols: ['#e8a03a', '#e8434f', '#3b6fd8'] }, col: [5.6, 11.7, 1.6, 0.6] },
        { p: 'workTable', x: 9, y: 8, w: 7, h: 3, col: [9, 8.1, 7, 2.1], inter: { id: 'ar_table', kind: 'look', name: '작업대', clue: 'c5' } },
        { p: 'desk', x: 18.6, y: 7.4, w: 3, h: 2.25, o: { book: true }, col: [18.6, 7.9, 3, 1.6], inter: { id: 'ar_log', kind: 'look', name: '작업 일지', clue: 'c6' } },
        { p: 'statue', x: 24.6, y: 8.8, w: 1.5, h: 2.5, col: [24.7, 10.4, 1.3, 0.8], inter: { id: 'ar_statue', kind: 'look', name: '석고상' } },
        { p: 'sink', x: 1.4, y: 12.3, w: 3, h: 2, col: [1.4, 12.8, 3, 1.4] },
        { p: 'paints', x: 16.6, y: 12.8, w: 2, h: 1, col: [16.6, 13.2, 2, 0.6] },
        { p: 'exitDoor', x: 12.5, y: 15, w: 3, h: 1, layer: 'wall', inter: exitTo('hallway', 28, 5.95, 0) },
      ],
      npcs: [{ id: 'NR', x: 7.4, y: 7.0, dir: 0 }, { id: 'T2', x: 12.6, y: 7.2, dir: 1, when: f => !!f.introDone && !f.trophyBack }],
      lights: { amb: '#eef0f2', list: [[12.5, 3.5, 100, '#fffbe8'], [16.5, 3.5, 100, '#fffbe8']] },
    },
    library: {
      name: '도서관', w: 28, h: 16, theme: { floor: 'wood', woodPal: ['#8a5a3a', '#7e5234', '#946242', '#74492e'], wall: '#6b4a35', wallDark: '#3a2418', wains: '#5a3826', base: '#2a1810' }, particles: 'dust',
      build() { return room(28, 16); },
      props: () => [
        { p: 'bookshelf', x: 1, y: 0.6, w: 5, h: 3.5, layer: 'wall' },
        { p: 'photoWall', x: 6.3, y: 1.0, w: 4, h: 2.25, layer: 'wall', inter: { id: 'li_photo', kind: 'look', name: '과거 축제 사진', rect: [6.3, 4.6, 4, 0.5] } },
        { p: 'archive', x: 11, y: 0.6, w: 4, h: 3.5, layer: 'wall', label: { t: '학교 역사 자료', x: 13, y: 0.42, plate: '#3a2418', size: 10 }, inter: { id: 'li_archive', kind: 'look', name: '학교 역사 자료 서가', clue: 'c7', rect: [11, 4.6, 4, 0.5] } },
        { p: 'archWindow', x: 15.6, y: 0.5, w: 2, h: 3, layer: 'wall' },
        { p: 'bookshelf', x: 18, y: 0.6, w: 5, h: 3.5, layer: 'wall', inter: { id: 'li_shelf', kind: 'look', name: '책장', rect: [18, 4.6, 5, 0.5] } },
        { p: 'archWindow', x: 23.6, y: 0.5, w: 2, h: 3, layer: 'wall' },
        { p: 'chair', x: 5, y: 6.6, w: 1, h: 1.3, o: { back: true, col: '#5a3420' }, col: [5, 7.2, 1, 0.6] }, { p: 'chair', x: 7.4, y: 6.6, w: 1, h: 1.3, o: { back: true, col: '#5a3420' }, col: [7.4, 7.2, 1, 0.6] },
        { p: 'readTable', x: 4, y: 7.6, w: 5, h: 2.5, col: [4, 8, 5, 1.5], inter: { id: 'li_table', kind: 'look', name: '열람 테이블' } },
        { p: 'chair', x: 5.4, y: 10.2, w: 1, h: 1.3, o: { col: '#5a3420' }, col: [5.4, 10.7, 1, 0.5] },
        { p: 'chair', x: 12.4, y: 6.6, w: 1, h: 1.3, o: { back: true, col: '#5a3420' }, col: [12.4, 7.2, 1, 0.6] },
        { p: 'readTable', x: 11, y: 7.6, w: 5, h: 2.5, col: [11, 8, 5, 1.5] },
        { p: 'chair', x: 14, y: 10.2, w: 1, h: 1.3, o: { col: '#5a3420' }, col: [14, 10.7, 1, 0.5] },
        { p: 'bookshelf', x: 21, y: 5.6, w: 5, h: 3.5, col: [21, 7.9, 5, 1.2] },
        { p: 'desk', x: 18.4, y: 11.2, w: 5, h: 2.25, o: { ledger: true, lamp: true }, col: [18.4, 11.7, 5, 1.5], label: { t: '대출 데스크', x: 20.9, y: 12.85, size: 9, color: '#ffe9c0' }, inter: { id: 'li_desk', kind: 'look', name: '대출 기록부', clue: 'x3' } },
        { p: 'cart', x: 2, y: 11.8, w: 2, h: 1.75, col: [2, 12.6, 2, 0.9] },
        { p: 'globe', x: 25.2, y: 11.8, w: 1, h: 1.75, col: [25.2, 13, 1, 0.5], inter: { id: 'li_globe', kind: 'look', name: '지구본' } },
        { p: 'exitDoor', x: 12.5, y: 15, w: 3, h: 1, layer: 'wall', inter: exitTo('hallway', 36.4, 5.95, 0) },
      ],
      npcs: [],
      lights: { amb: '#b09078', list: [[6.5, 7.8, 80, '#ffd890'], [13.5, 7.8, 80, '#ffd890'], [16.6, 2.5, 70, '#ffc880'], [24.6, 2.5, 70, '#ffc880'], [21.6, 11.3, 60, '#ffd890'], [13, 3.6, 60, '#ffe8b0']] },
    },
  };


  /* ---------------- v11 맵 확장 ----------------
     기존 맵을 그대로 옮겨 넓힌다: 벽에 붙은 소품은 그대로, 바닥 소품·NPC·조명은 늘어난 공간 가운데로(oyF),
     아래 출구는 새 아래 벽으로(dH). 운동장은 배경판(36×22)을 가운데(+7칸)에 두고 서쪽·동쪽·남쪽을 새로 만든다.
     다른 맵의 문에서 들어오는 도착 좌표(spawn)도 같은 규칙으로 바꾼다(pos). 예전 저장 위치도 pos로 옮긴다. */
  const MAPX = {
    playground: { ow: 36, oh: 22, W: 50, H: 32, ox: 7, oyF: 0, fixedY: true },
    hallway: { ow: 42, oh: 15, W: 52, H: 18, ox: 0, oyF: 1 },
    exhibit: { ow: 28, oh: 16, W: 36, H: 22, ox: 4, oyF: 3 },
    council: { ow: 28, oh: 16, W: 36, H: 22, ox: 4, oyF: 3 },
    art: { ow: 28, oh: 16, W: 36, H: 22, ox: 4, oyF: 3 },
    library: { ow: 28, oh: 16, W: 36, H: 22, ox: 4, oyF: 3 },
  };
  function remapY(m, y, kind) {
    const c = MAPX[m]; if (!c || c.fixedY) return y;
    const dH = c.H - c.oh;
    if (kind === 'wall') return y;
    if (kind === 'bottom') return y + dH;
    if (kind === 'door') return y <= 6.5 ? y : (y >= c.oh - 3 ? y + dH : y + c.oyF);   // 문으로 들어올 때: 아래 출구 앞 도착점은 새 출구 앞으로
    if (kind === 'spawn') return y <= 6.5 ? y : (y >= c.oh - 1.6 ? y + dH : y + c.oyF); // 일반 위치(저장 위치·연출 좌표)
    return y + c.oyF;
  }
  function pos(m, x, y) { const c = MAPX[m]; return c ? [x + c.ox, remapY(m, y, 'spawn')] : [x, y]; }
  function shiftProp(m, p) {
    const c = MAPX[m]; const q = JSON.parse(JSON.stringify(p)); if (p.o) q.o = Object.assign({}, p.o);
    const y0 = p.y !== undefined ? p.y : (p.inter && p.inter.rect ? p.inter.rect[1] : 0);
    const kind = (p.layer === 'wall' && y0 < 5) || y0 < 5.6 ? 'wall' : (p.p === 'exitDoor' || y0 >= c.oh - 1.5) ? 'bottom' : 'floor';
    const d = remapY(m, y0, kind) - y0;
    if (q.x !== undefined) { q.x += c.ox; q.y += d; }
    if (Array.isArray(q.col)) { q.col[0] += c.ox; q.col[1] += d; }
    if (q.label) { q.label.x += c.ox; q.label.y += d; }
    if (q.inter) {
      if (q.inter.rect) { q.inter.rect[0] += c.ox; q.inter.rect[1] += d; }
      if (q.inter.to && q.inter.spawn) { const s = q.inter.spawn, c2 = MAPX[q.inter.to]; q.inter.spawn = c2 ? [s[0] + c2.ox, remapY(q.inter.to, s[1], 'door'), s[2]] : s; }
    }
    if (m === 'playground') q.inPlate = true; // 배경판 안에 그려져 있던 소품(나무·본관 등은 화면에 다시 그리지 않음)
    return q;
  }
  function lightsShift(m, list) { const c = MAPX[m]; return list.map(l => [l[0] + c.ox, l[1] < 4 ? l[1] : remapY(m, l[1], l[1] >= c.oh - 2 ? 'bottom' : 'floor'), l[2], l[3]]); }
  const EXTRA = {}, ROUTES = {};

  // 운동장 50×32: 가운데 배경판 광장 + 서쪽 산책로 · 동쪽 휴식 공간 · 남쪽 포토존·관람석·산책길
  EXTRA.playground = (ev) => [
    // v12: 운동장 정문(도입부 등장 장소) · 축제 포스터(별의 상징 소개)
    { p: 'gate', x: 15.5, y: 28.4, w: 5, h: 3.5, col: [15.5, 30.5, 0.9, 1.4], label: { t: '가을 축제', x: 18, y: 29.2, size: 9, color: '#a8402a' }, inter: { id: 'pg_gate', kind: 'look', name: '운동장 정문', rect: [16.4, 31.3, 3.2, 0.5] } },
    { id: 'pg_gate_r', col: [19.6, 30.5, 0.9, 1.4] },
    { p: 'fposter', x: 14.2, y: 27.7, w: 2, h: 2.5, col: [14.5, 29.8, 1.4, 0.4], inter: { id: 'pg_poster', kind: 'look', name: '축제 포스터' } },
    { p: 'tree', x: 0.2, y: 5.6, w: 3, h: 4, o: { leaf: 'orange' }, col: [1.3, 8.9, 0.8, 0.6] }, { p: 'tree', x: 3.8, y: 9.4, w: 3, h: 4, o: { leaf: 'yellow' }, col: [4.9, 12.7, 0.8, 0.6] },
    { p: 'tree', x: 0.2, y: 13.2, w: 3, h: 4, o: { leaf: 'red' }, col: [1.3, 16.5, 0.8, 0.6] }, { p: 'tree', x: 3.6, y: 17.6, w: 3, h: 4, o: { leaf: 'green' }, col: [4.7, 20.9, 0.8, 0.6] },
    { p: 'bench', x: 0.8, y: 10.6, w: 3, h: 1.5, col: [0.9, 10.8, 2.8, 1.2], inter: { id: 'pg_walkbench', kind: 'look', name: '산책로 벤치' } },
    { p: 'lamp', x: 5.1, y: 14.4, w: 1, h: 3.5, col: [5.3, 17.5, 0.6, 0.4] },
    { p: 'chalk', x: 4.2, y: 6.4, w: 1.5, h: 2, col: [4.3, 7.8, 1.3, 0.6], label: { t: '산책로', x: 4.95, y: 7.05, size: 9, color: '#ffffff' }, inter: { id: 'pg_walksign', kind: 'look', name: '산책로 안내판' } },
    { p: 'bush', x: 0.4, y: 20.6, w: 2, h: 1.5, o: { leaf: 'orange' } },
    // 동쪽 휴식 공간
    { p: 'table', x: 44, y: 9.6, w: 3, h: 2, o: { papers: 1 }, col: [44, 9.8, 3, 1.5], inter: { id: 'pg_resttable', kind: 'look', name: '휴식 테이블' } },
    { p: 'chair', x: 43, y: 9.9, w: 1, h: 1.3, col: [43, 10.4, 1, 0.6] }, { p: 'chair', x: 47.1, y: 9.9, w: 1, h: 1.3, col: [47.1, 10.4, 1, 0.6] },
    { p: 'table', x: 44, y: 14.6, w: 3, h: 2, col: [44, 14.8, 3, 1.5] },
    { p: 'chair', x: 43, y: 14.9, w: 1, h: 1.3, col: [43, 15.4, 1, 0.6] }, { p: 'chair', x: 47.1, y: 14.9, w: 1, h: 1.3, col: [47.1, 15.4, 1, 0.6] },
    { p: 'cart', x: 46, y: 18.2, w: 2, h: 1.75, col: [46, 19, 2, 0.9], label: { t: '음료', x: 47, y: 18.75, size: 8, color: '#ffffff' }, inter: { id: 'pg_drinks', kind: 'look', name: '음료 수레' } },
    { p: 'tree', x: 46.6, y: 5.4, w: 3, h: 4, o: { leaf: 'yellow' }, col: [47.7, 8.7, 0.8, 0.6] }, { p: 'plant', x: 43.2, y: 18.4, w: 1, h: 2, col: [43.3, 19.9, 0.8, 0.5] },
    { p: 'lamp', x: 43.4, y: 12.0, w: 1, h: 3.5, col: [43.6, 15.1, 0.6, 0.4] },
    { p: 'chalk', x: 44.6, y: 6.4, w: 1.5, h: 2, col: [44.7, 7.8, 1.3, 0.6], label: { t: '휴식 공간', x: 45.35, y: 7.05, size: 8, color: '#ffffff' } },
    // 남쪽: 포토존(가운데) · 관람석(동쪽) · 산책길(서쪽)
    { p: 'board', x: 22.6, y: 26.2, w: 5, h: 3.25, col: [23, 28.7, 4.2, 0.75], label: { t: '★ 포토존 ★', x: 25.1, y: 26.9, size: 10, color: '#ffe9a8' }, inter: { id: 'pg_photo', kind: 'look', name: '축제 포토존' } },
    { p: 'balloons', x: 21.6, y: 26.4, w: 1, h: 2.2 }, { p: 'balloons', x: 27.8, y: 26.4, w: 1, h: 2.2 },
    { p: 'planter', x: 29.4, y: 28.2, w: 2, h: 1.5, col: [29.4, 28.4, 2, 1.3] },
    { p: 'bench', x: 34, y: 24.0, w: 3, h: 1.5, col: [34.1, 24.2, 2.8, 1.2] }, { p: 'bench', x: 38, y: 24.0, w: 3, h: 1.5, col: [38.1, 24.2, 2.8, 1.2] },
    { p: 'bench', x: 34, y: 27.4, w: 3, h: 1.5, col: [34.1, 27.6, 2.8, 1.2] }, { p: 'bench', x: 38, y: 27.4, w: 3, h: 1.5, col: [38.1, 27.6, 2.8, 1.2], inter: { id: 'pg_seats', kind: 'look', name: '공연 관람석' } },
    { p: 'chalk', x: 41.6, y: 23.4, w: 1.5, h: 2, col: [41.7, 24.8, 1.3, 0.6], label: { t: '관람석', x: 42.35, y: 24.05, size: 9, color: '#ffffff' } },
    { p: 'tree', x: 1.0, y: 22.2, w: 3, h: 4, o: { leaf: 'red' }, col: [2.1, 25.5, 0.8, 0.6] }, { p: 'tree', x: 6.4, y: 25.8, w: 3, h: 4, o: { leaf: 'orange' }, col: [7.5, 29.1, 0.8, 0.6] },
    { p: 'tree', x: 11.6, y: 23.0, w: 3, h: 4, o: { leaf: 'yellow' }, col: [12.7, 26.3, 0.8, 0.6] }, { p: 'tree', x: 44.6, y: 22.4, w: 3, h: 4, o: { leaf: 'green' }, col: [45.7, 25.7, 0.8, 0.6] },
    { p: 'tree', x: 46.4, y: 26.8, w: 3, h: 4, o: { leaf: 'orange' }, col: [47.5, 30.1, 0.8, 0.6] },
    { p: 'bench', x: 8.6, y: 22.8, w: 3, h: 1.5, col: [8.7, 23.0, 2.8, 1.2] }, { p: 'lamp', x: 15.6, y: 24.6, w: 1, h: 3.5, col: [15.8, 27.7, 0.6, 0.4] }, { p: 'lamp', x: 32.4, y: 24.6, w: 1, h: 3.5, col: [32.6, 27.7, 0.6, 0.4] },
    { p: 'bush', x: 3.0, y: 29.6, w: 2, h: 1.5, o: { leaf: 'green' } }, { p: 'bush', x: 11.0, y: 29.8, w: 2, h: 1.5, o: { leaf: 'orange' } }, { p: 'bush', x: 35.6, y: 29.8, w: 2, h: 1.5, o: { leaf: 'green' } }, { p: 'bush', x: 41.2, y: 29.6, w: 2, h: 1.5, o: { leaf: 'orange' } },
    { p: 'chalk', x: 9.6, y: 27.0, w: 1.5, h: 2, col: [9.7, 28.4, 1.3, 0.6], label: { t: '산책길', x: 10.35, y: 27.65, size: 9, color: '#ffffff' } },
  ];
  ROUTES.playground = {
    // v12: 수아는 체험 부스 안(booth_craft)으로. 새 무대·부스 자리에 맞춰 경로 조정, 오가는 학생(C2·C3·C5) 추가
    DY: [[27.4, 20.6, 3], [22.4, 16.2, 5], [25.2, 23.4, 3], [33.6, 22.6, 2.5]],                        // 분식 부스 앞 ↔ 무대 옆 구경 ↔ 남쪽 길
    VS: [[27.0, 12.2, 3], [19.8, 13.6, 3.5], [35.4, 20.6, 3], [25.0, 25.2, 4], [38.8, 26.0, 2.5]],     // 부스·무대·포토존·관람석을 천천히
    VS2: [[28.4, 12.6, 3], [21.2, 13.6, 3.5], [37.3, 22.6, 3], [26.4, 25.4, 4], [40.0, 26.2, 2.5]],
    C2: [[10.3, 22.4, 3], [3.4, 17.0, 3], [3.4, 9.6, 4], [6.3, 12.9, 2]],                              // 서쪽 산책로
    C3: [[45.6, 17.0, 4], [45.4, 22.4, 3], [39.0, 24.0, 3], [43.5, 19.6, 2]],                          // 동쪽 휴식 공간
    C5: [[22.0, 23.6, 3], [29.6, 24.6, 3], [25.0, 22.2, 4], [33.0, 12.0, 3]],                          // 포토존 ↔ 안내판 쪽
  };
  // 복도 52×18: 오른쪽 끝에 휴식 공간 · 축제 준비실(잠김) · 자판기, 아래쪽에 벤치·화분
  EXTRA.hallway = () => [
    { p: 'windowWall', x: 42.6, y: 0.9, w: 3, h: 2, layer: 'wall' },
    { p: 'door', x: 46.2, y: 1.9, w: 2, h: 3, o: { col: '#6a6a7a' }, layer: 'wall', label: { t: '축제 준비실', x: 47.2, y: 1.45, plate: '#3a3a4a', size: 9 }, inter: { id: 'h_prep', kind: 'look', name: '축제 준비실', rect: [46.2, 4.6, 2, 0.5] } },
    { p: 'poster', x: 48.8, y: 1.6, w: 1, h: 1.4, o: { col: '#f3c23b', star: true }, layer: 'wall' },
    { p: 'cabinet', x: 49.6, y: 4.8, w: 1.5, h: 2.5, col: [49.6, 6.4, 1.5, 0.8], label: { t: '자판기', x: 50.35, y: 5.3, size: 8, color: '#ffffff' }, inter: { id: 'h_vending', kind: 'look', name: '자판기' } },
    { p: 'bench', x: 43.6, y: 8.2, w: 3, h: 1.5, col: [43.7, 8.4, 2.8, 1.2] }, { p: 'plant', x: 42.4, y: 12.6, w: 1, h: 2, col: [42.5, 14.1, 0.8, 0.5] },
    { p: 'bench', x: 6.4, y: 13.6, w: 3, h: 1.5, col: [6.5, 13.8, 2.8, 1.2] }, { p: 'bench', x: 33.6, y: 13.6, w: 3, h: 1.5, col: [33.7, 13.8, 2.8, 1.2] },
    { p: 'plant', x: 26.4, y: 13.4, w: 1, h: 2, col: [26.5, 14.9, 0.8, 0.5] }, { p: 'plant', x: 15.4, y: 13.4, w: 1, h: 2, col: [15.5, 14.9, 0.8, 0.5] },
    { p: 'bins', x: 47.6, y: 13.6, w: 1.5, h: 1.5, col: [47.6, 14.2, 1.5, 0.9] },
  ];
  ROUTES.hallway = {
    MJ: [[12.0, 7.0, 4], [9.2, 7.4, 2.5], [12.6, 6.6, 3], [16.2, 7.6, 2.5]],                       // 방송실 앞에서 업무
    JH: [[31.6, 9.8, 3.5], [36.4, 10.2, 3], [31.0, 11.8, 2.5], [27.4, 10.4, 3], [17.2, 8.0, 7]],  // 캐릭터 업데이트: 방송실 앞까지 쓸고 민준과 인사                   // 청소 구역
  };
  EXTRA.exhibit = () => [
    { p: 'frame', x: 1.0, y: 1.2, w: 2, h: 1.6, o: { col: '#c0a080' }, layer: 'wall' }, { p: 'frame', x: 33.0, y: 1.2, w: 2, h: 1.6, o: { col: '#90a8c0' }, layer: 'wall' },
    { p: 'statue', x: 1.6, y: 14.4, w: 1.5, h: 2.5, col: [1.7, 16.0, 1.3, 0.8] }, { p: 'statue', x: 32.8, y: 14.4, w: 1.5, h: 2.5, col: [32.9, 16.0, 1.3, 0.8] },
    { p: 'sofa', x: 5, y: 18.4, w: 4, h: 2, col: [5, 18.7, 4, 1.6] }, { p: 'sofa', x: 27, y: 18.4, w: 4, h: 2, col: [27, 18.7, 4, 1.6] },
    { p: 'plant', x: 1.2, y: 5.0, w: 1, h: 2, col: [1.3, 6.5, 0.8, 0.5] }, { p: 'plant', x: 33.8, y: 5.0, w: 1, h: 2, col: [33.9, 6.5, 0.8, 0.5] },
    { p: 'table', x: 30.4, y: 6.0, w: 2, h: 1.6, o: { papers: 1 }, col: [30.4, 6.2, 2, 1.2], inter: { id: 'ex_guestbook', kind: 'look', name: '방명록' } },
  ];
  EXTRA.council = () => [
    { p: 'windowIn', x: 30.6, y: 0.8, w: 3, h: 2.25, layer: 'wall' },
    { p: 'bookshelf', x: 1.0, y: 7.4, w: 2.5, h: 3.5, col: [1.0, 9.8, 2.5, 1.0], inter: { id: 'co_minutes', kind: 'look', name: '회의록 책장' } },
    { p: 'table', x: 24, y: 17.6, w: 4, h: 2, o: { papers: 2 }, col: [24, 17.8, 4, 1.5] },
    { p: 'chair', x: 23, y: 17.9, w: 1, h: 1.3, col: [23, 18.4, 1, 0.6] }, { p: 'chair', x: 28.1, y: 17.9, w: 1, h: 1.3, col: [28.1, 18.4, 1, 0.6] },
    { p: 'plant', x: 33.6, y: 5.0, w: 1, h: 2, col: [33.7, 6.5, 0.8, 0.5] }, { p: 'cabinet', x: 33.2, y: 13.4, w: 1.5, h: 2.5, col: [33.2, 15.0, 1.5, 0.8] },
    { p: 'flag', x: 34.0, y: 0.9, w: 1, h: 2.5, layer: 'wall' },
  ];
  EXTRA.art = () => [
    { p: 'windowIn', x: 31.2, y: 0.8, w: 3, h: 2.25, layer: 'wall' },
    { p: 'easel', x: 2.0, y: 16.4, w: 2, h: 3, o: { cols: ['#b06ad8', '#f08bb0', '#5aa0e8'] }, col: [2.2, 18.7, 1.6, 0.6], inter: { id: 'ar_easel2', kind: 'look', name: '미완성 그림' } },
    { p: 'easel', x: 31.0, y: 7.0, w: 2, h: 3, o: { cols: ['#4bb36b', '#f3c23b', '#e8434f'] }, col: [31.2, 9.3, 1.6, 0.6] },
    { p: 'table', x: 23.6, y: 17.6, w: 4, h: 2, o: { papers: 3 }, col: [23.6, 17.8, 4, 1.5] }, { p: 'paints', x: 28.4, y: 18.4, w: 2, h: 1, col: [28.4, 18.8, 2, 0.6] },
    { p: 'plant', x: 1.2, y: 5.0, w: 1, h: 2, col: [1.3, 6.5, 0.8, 0.5] }, { p: 'statue', x: 33.0, y: 14.6, w: 1.5, h: 2.5, col: [33.1, 16.2, 1.3, 0.8] },
  ];
  ROUTES.art = { NR: [[11.4, 10.0, 4], [13.2, 14.6, 3.5], [7.6, 11.8, 3], [21.0, 14.4, 3]] };   // 이젤 ↔ 작업대 ↔ 책상
  ROUTES.council = { SY: [[10.4, 10.4, 5], [16.6, 7.6, 3.5], [27.0, 13.8, 3.5], [11.4, 16.6, 3]] }; // 회의 테이블·화이트보드·책상
  EXTRA.library = () => [
    { p: 'bookshelf', x: 0.8, y: 7.2, w: 2.5, h: 3.5, col: [0.8, 9.6, 2.5, 1.1] }, { p: 'bookshelf', x: 0.8, y: 12.6, w: 2.5, h: 3.5, col: [0.8, 15.0, 2.5, 1.1] },
    { p: 'bookshelf', x: 32.8, y: 7.2, w: 2.5, h: 3.5, col: [32.8, 9.6, 2.5, 1.1] }, { p: 'bookshelf', x: 32.8, y: 12.6, w: 2.5, h: 3.5, col: [32.8, 15.0, 2.5, 1.1] },
    { p: 'readTable', x: 27.4, y: 18.0, w: 5, h: 2.5, col: [27.4, 18.4, 5, 1.5], inter: { id: 'li_paper', kind: 'look', name: '학교 신문' } },
    { p: 'chair', x: 28.8, y: 17.0, w: 1, h: 1.3, o: { back: true, col: '#5a3420' }, col: [28.8, 17.6, 1, 0.6] }, { p: 'chair', x: 30.8, y: 17.0, w: 1, h: 1.3, o: { back: true, col: '#5a3420' }, col: [30.8, 17.6, 1, 0.6] },
    { p: 'archWindow', x: 31.6, y: 0.5, w: 2, h: 3, layer: 'wall' }, { p: 'plant', x: 5.2, y: 18.6, w: 1, h: 2, col: [5.3, 20.1, 0.8, 0.5] },
  ];
  // 새 장소: 방송실(24×15) — 민준의 방송 준비 공간(부가 활동), 새 핵심 단서 없음
  MAPS.broadcast = {
    name: '방송실', w: 24, h: 15, theme: { floor: 'concrete', wall: '#3e4a5e', wallDark: '#1e2432', wains: '#2e3646', base: '#141a24' }, particles: 'dust',
    build() { return room(24, 15); },
    props: () => [
      { p: 'windowIn', x: 1.6, y: 0.8, w: 3, h: 2.25, layer: 'wall' },
      { p: 'poster', x: 5.4, y: 1.0, w: 2.6, h: 1.4, o: { col: '#c8323c' }, layer: 'wall', label: { t: 'ON AIR', x: 6.7, y: 1.7, size: 10, color: '#ffffff' } },
      { p: 'whiteboard', x: 8.6, y: 0.9, w: 5, h: 2.5, layer: 'wall', inter: { id: 'bc_cue', kind: 'look', name: '폐회식 큐시트', rect: [8.6, 4.6, 5, 0.5] } },
      { p: 'bookshelf', x: 15.2, y: 0.6, w: 4, h: 3.5, layer: 'wall', label: { t: '방송 자료', x: 17.2, y: 0.42, plate: '#1e2432', size: 9 }, inter: { id: 'bc_archive', kind: 'look', name: '방송 자료 책장', rect: [15.2, 4.6, 4, 0.5] } },
      { p: 'cabinet', x: 20.6, y: 4.8, w: 1.5, h: 2.5, col: [20.6, 6.4, 1.5, 0.8], inter: { id: 'bc_gear', kind: 'look', name: '장비 보관함' } },
      { p: 'mixer', x: 8.1, y: 7.6, w: 5, h: 2.25, col: [8.1, 8.2, 5, 1.6], label: { t: '방송 믹서', x: 10.6, y: 10.1, size: 9, color: '#ffe9c0' }, inter: { id: 'bc_console', kind: 'look', name: '방송 믹서 콘솔' } },
      { p: 'speaker', x: 1.2, y: 4.4, w: 1.5, h: 3, col: [1.4, 6.9, 1.1, 0.5] }, { p: 'speaker', x: 13.8, y: 4.4, w: 1.5, h: 3, col: [14.0, 6.9, 1.1, 0.5] },
      { p: 'micStand', x: 14.2, y: 8.2, w: 1, h: 3, col: [14.3, 10.7, 0.8, 0.4], inter: { id: 'bc_mic', kind: 'look', name: '마이크와 방송 대본' } },
      { p: 'chair', x: 10.1, y: 10.0, w: 1, h: 1.3, col: [10.1, 10.5, 1, 0.5] },
      { p: 'table', x: 15.6, y: 9.2, w: 3, h: 1.8, o: { papers: 2 }, col: [15.6, 9.4, 3, 1.4] },
      { p: 'sofa', x: 1.6, y: 10.6, w: 4, h: 2, col: [1.6, 10.9, 4, 1.6] }, { p: 'plant', x: 21.6, y: 11.2, w: 1, h: 2, col: [21.7, 12.7, 0.8, 0.5] },
      { p: 'cart', x: 17.4, y: 12.0, w: 2, h: 1.75, col: [17.4, 12.8, 2, 0.9] },
      { p: 'exitDoor', x: 10.5, y: 14, w: 3, h: 1, layer: 'wall', inter: exitTo('hallway', 12, 5.95, 0) },
    ],
    npcs: [],
    lights: { amb: '#a8b4cc', list: [[3.1, 3.2, 70, '#e0ecff'], [10.6, 8.6, 70, '#ffe8b0'], [6.7, 2.2, 40, '#ff8080']] },
  };
  // v12: 실내 공간 개성 소품(전시실 조명·안내판 / 학생회실 게시판·문서 보관장 / 미술실 작품 진열대·붓통 / 도서관 자료 코너)
  { const o = EXTRA.exhibit; EXTRA.exhibit = ev => o(ev).concat([
    { p: 'spotlight', x: 6.7, y: 3.2, w: 1.5, h: 3.5, layer: 'wall' }, { p: 'spotlight', x: 27.8, y: 3.2, w: 1.5, h: 3.5, layer: 'wall' },
    { p: 'infoPanel', x: 9.6, y: 12.6, w: 1.5, h: 2.5, col: [9.9, 14.6, 0.9, 0.5], inter: { id: 'ex_panel1', kind: 'look', name: '전시 안내판' } },
    { p: 'infoPanel', x: 25.0, y: 12.6, w: 1.5, h: 2.5, col: [25.3, 14.6, 0.9, 0.5], inter: { id: 'ex_panel2', kind: 'look', name: '전시 안내판' } },
  ]); }
  { const o = EXTRA.council; EXTRA.council = ev => o(ev).concat([
    { p: 'noticeBoard', x: 1.2, y: 0.9, w: 4, h: 2.25, layer: 'wall', inter: { id: 'co_notice', kind: 'look', name: '학생회 게시판', rect: [1.2, 4.6, 4, 0.5] } },
    { p: 'docCabinet', x: 1.2, y: 11.4, w: 2, h: 3, col: [1.2, 13.6, 2, 0.8], inter: { id: 'co_docs', kind: 'look', name: '문서 보관장' } },
  ]); }
  { const o = EXTRA.art; EXTRA.art = ev => o(ev).concat([
    { p: 'artRack', x: 22.4, y: 2.6, w: 4, h: 3, col: [22.4, 5.0, 4, 0.6], inter: { id: 'ar_rack', kind: 'look', name: '작품 진열대' } },
    { p: 'brushJar', x: 23.0, y: 15.6, w: 1, h: 1.5, col: [23.1, 16.6, 0.8, 0.5] },
  ]); }
  { const o = EXTRA.library; EXTRA.library = ev => o(ev).concat([
    { p: 'catalog', x: 12.4, y: 15.0, w: 2.5, h: 2.5, col: [12.4, 16.8, 2.5, 0.7], inter: { id: 'li_catalog', kind: 'look', name: '자료 코너(목록함)' } },
  ]); }
  // 확장 적용
  for (const m of Object.keys(MAPX)) {
    const def = MAPS[m], c = MAPX[m], orig = def.props, ex = EXTRA[m] || (() => []);
    def.props = (ev) => orig(ev).map(p => shiftProp(m, p)).concat(ex(ev));
    def.npcs = def.npcs.map(n => Object.assign({}, n, { x: n.x + c.ox, y: remapY(m, n.y, 'floor') }));
    if (def.blocks) def.blocks = def.blocks.map(b => [b[0] + c.ox, b[1], b[2], b[3]]);
    if (def.theme && def.theme.runner) def.theme = Object.assign({}, def.theme, { runner: def.theme.runner.map(v => v + c.ox) });
    if (def.lights.list) def.lights = Object.assign({}, def.lights, { list: lightsShift(m, def.lights.list) });
    else def.lights = { day: Object.assign({}, def.lights.day, { list: lightsShift(m, def.lights.day.list) }), eve: Object.assign({}, def.lights.eve, { list: lightsShift(m, def.lights.eve.list).concat([[5.6, 15.1, 70, '#ffd88a'], [43.9, 12.7, 70, '#ffd88a'], [16.1, 25.3, 70, '#ffd88a'], [32.9, 25.3, 70, '#ffd88a'], [25.1, 27.4, 90, '#ffcf80']]) }) };
    def.w = c.W; def.h = c.H; def.routes = ROUTES[m] || {};
  }
  MAPS.broadcast.routes = {};
  /* ---------------- v12 축제 부스 내부(입장 가능) ----------------
     운동장 부스 입구 → 페이드 → 내부. 담당자가 실제로 서 있고, 작업대·주문대에서 미니게임을 시작한다(main.js MINI). 좌표는 이 맵 기준. */
  MAPS.booth_craft = {
    name: '별 키링 체험 부스', w: 24, h: 14, theme: { floor: 'wood', woodPal: ['#c8a070', '#bf9666', '#d0a878', '#b88e60'], wall: '#dfe6f6', wallDark: '#2c50a8', wains: '#f4e6c8', base: '#3b6fd8', wallStripe: true }, particles: 'sparkle',
    build() { return room(24, 14); },
    props: () => [
      { p: 'flag', x: 1.2, y: 0.6, w: 1, h: 2.5, layer: 'wall' }, { p: 'flag', x: 21.8, y: 0.6, w: 1, h: 2.5, layer: 'wall' },
      { p: 'poster', x: 8.6, y: 1.0, w: 1.6, h: 1.6, o: { col: '#f3c23b', star: true }, layer: 'wall', inter: { id: 'bk_howto', kind: 'look', name: '만들기 안내문', rect: [8.2, 4.6, 2.4, 0.5] } },
      { p: 'poster', x: 11.4, y: 1.0, w: 1.6, h: 1.6, o: { col: '#f08bb0', star: true }, layer: 'wall' }, { p: 'poster', x: 14.2, y: 1.0, w: 1.6, h: 1.6, o: { col: '#5aa0e8', star: true }, layer: 'wall' },
      { p: 'beadShelf', x: 1.0, y: 2.2, w: 3, h: 3.5, col: [1.0, 4.7, 3, 1.0], inter: { id: 'bk_beads', kind: 'look', name: '구슬 진열대' } },
      { p: 'beadShelf', x: 4.4, y: 2.2, w: 3, h: 3.5, col: [4.4, 4.7, 3, 1.0] },
      { p: 'keyringDisplay', x: 16.8, y: 2.4, w: 2.5, h: 3, col: [17.0, 4.9, 2.1, 0.5], inter: { id: 'bk_display', kind: 'look', name: '완성 키링 전시판' } },
      { p: 'keyringDisplay', x: 19.8, y: 2.4, w: 2.5, h: 3, col: [20.0, 4.9, 2.1, 0.5] },
      { p: 'keyringTable', x: 6.5, y: 6.0, w: 6, h: 3, col: [6.5, 6.4, 6, 1.9], label: { t: '키링 작업대', x: 9.5, y: 9.35, size: 8, color: '#5a3a24' }, inter: { id: 'bk_table', kind: 'look', name: '키링 작업대', rect: [6.7, 8.4, 5.6, 0.5] } },
      { p: 'chair', x: 7.6, y: 9.1, w: 1, h: 1.3, col: [7.6, 9.6, 1, 0.5] }, { p: 'chair', x: 10.4, y: 9.1, w: 1, h: 1.3, col: [10.4, 9.6, 1, 0.5] },
      { p: 'table', x: 15.0, y: 8.2, w: 3, h: 2, o: { papers: 2 }, col: [15.0, 8.4, 3, 1.5], inter: { id: 'bk_wait', kind: 'look', name: '체험 대기석' } },
      { p: 'chair', x: 14.0, y: 8.5, w: 1, h: 1.3, col: [14.0, 9.0, 1, 0.6] }, { p: 'chair', x: 18.1, y: 8.5, w: 1, h: 1.3, col: [18.1, 9.0, 1, 0.6] },
      { p: 'balloons', x: 1.4, y: 9.4, w: 1, h: 2.2 }, { p: 'balloons', x: 22.0, y: 9.2, w: 1, h: 2.2 }, { p: 'balloons', x: 13.0, y: 4.0, w: 1, h: 2.2 },
      { p: 'plant', x: 2.6, y: 10.6, w: 1, h: 2, col: [2.7, 12.1, 0.8, 0.5] }, { p: 'plant', x: 20.4, y: 10.8, w: 1, h: 2, col: [20.5, 12.3, 0.8, 0.5] },
      { p: 'cart', x: 20.6, y: 6.6, w: 2, h: 1.75, col: [20.6, 7.4, 2, 0.9], inter: { id: 'bk_cart', kind: 'look', name: '재료 수레' } },
      { p: 'exitDoor', x: 10.5, y: 13, w: 3, h: 1, layer: 'wall', inter: { id: 'bk_exit', kind: 'door', name: '운동장으로 나가기', to: 'playground', spawn: [12, 16.9, 0] } },
    ],
    npcs: [{ id: 'SA', x: 13.8, y: 7.4, dir: 1, turns: [[1, 6], [0, 4], [3, 2.5]] }],
    routes: {},
    lights: { amb: '#fff4e6', list: [[9.5, 7, 100, '#fff0c0'], [3, 4.2, 60, '#ffe0a0'], [19.5, 4.2, 60, '#ffe0a0'], [16.5, 9, 60, '#fff0c0']] },
  };
  MAPS.booth_food = {
    name: '분식 부스', w: 26, h: 14, theme: { floor: 'wood', woodPal: ['#a87a50', '#9e7048', '#b28458', '#946842'], wall: '#9a6a44', wallDark: '#5a3420', wains: '#d8434f', base: '#7a2a30' }, particles: 'steam',
    build() { return room(26, 14); },
    props: () => [
      { p: 'menuBoard', x: 10.8, y: 0.7, w: 4, h: 2, layer: 'wall', inter: { id: 'bf_menu', kind: 'look', name: '메뉴판', rect: [10.8, 4.6, 4, 0.5] } },
      { p: 'windowIn', x: 2.0, y: 0.8, w: 3, h: 2.25, layer: 'wall' }, { p: 'windowIn', x: 6.2, y: 0.8, w: 3, h: 2.25, layer: 'wall' },
      { p: 'poster', x: 16.0, y: 1.0, w: 1.6, h: 1.6, o: { col: '#d8434f', star: true }, layer: 'wall' },
      { p: 'ingredientShelf', x: 18.2, y: 1.8, w: 4, h: 3, col: [18.2, 4.2, 4, 0.8], inter: { id: 'bf_shelf', kind: 'look', name: '재료 선반' } },
      { p: 'ingredientShelf', x: 22.0, y: 1.8, w: 4, h: 3, col: [22.0, 4.2, 3.6, 0.8] },
      { p: 'foodCounter', x: 3.0, y: 5.4, w: 7, h: 3, col: [3.0, 6.1, 7, 1.9], label: { t: '주문대', x: 6.5, y: 8.75, size: 8, color: '#fff4dc' }, inter: { id: 'bf_counter', kind: 'look', name: '주문대', rect: [3.4, 8.0, 6.2, 0.5] } },
      { p: 'table', x: 14.4, y: 8.0, w: 3, h: 2, col: [14.4, 8.2, 3, 1.5] }, { p: 'chair', x: 13.4, y: 8.3, w: 1, h: 1.3, col: [13.4, 8.8, 1, 0.6] }, { p: 'chair', x: 17.5, y: 8.3, w: 1, h: 1.3, col: [17.5, 8.8, 1, 0.6] },
      { p: 'table', x: 20.4, y: 8.0, w: 3, h: 2, col: [20.4, 8.2, 3, 1.5] }, { p: 'chair', x: 19.4, y: 8.3, w: 1, h: 1.3, col: [19.4, 8.8, 1, 0.6] },
      { p: 'plant', x: 24.4, y: 10.6, w: 1, h: 2, col: [24.5, 12.1, 0.8, 0.5] }, { p: 'plant', x: 1.0, y: 5.0, w: 1, h: 2, col: [1.1, 6.5, 0.8, 0.5] },
      { p: 'bins', x: 1.0, y: 11.2, w: 1.5, h: 1.5, col: [1.0, 11.8, 1.5, 0.9] }, { p: 'cart', x: 3.2, y: 10.8, w: 2, h: 1.75, col: [3.2, 11.6, 2, 0.9] },
      { p: 'exitDoor', x: 11.5, y: 13, w: 3, h: 1, layer: 'wall', inter: { id: 'bf_exit', kind: 'door', name: '운동장으로 나가기', to: 'playground', spawn: [21.0, 56.6, 0] } },
    ],
    npcs: [{ id: 'C1', x: 11.0, y: 7.2, dir: 1, turns: [[1, 5], [0, 4], [3, 2.5]] }, { id: 'C4', x: 23.9, y: 8.9, dir: 1 }],
    routes: {},
    lights: { amb: '#ffe8d0', list: [[6.5, 6.4, 100, '#ffd080'], [17.5, 8.4, 80, '#ffd8a0'], [3.5, 2, 60, '#fff0c0'], [7.7, 2, 60, '#fff0c0']] },
  };
  // 새 크기의 바닥·벽 격자
  MAPS.playground.plate = [7, 0];
  MAPS.playground.build = () => {
    const g = grid(50, 32, 'g');
    fill(g, 9, 7, 32, 13, 'p'); fill(g, 22, 5, 6, 2, 'p');                  // 배경판 광장(대체 그래픽용)
    fill(g, 19, 20, 12, 7, 'p'); fill(g, 2, 24, 46, 2, 'p');                // 남쪽 길
    fill(g, 2, 8, 3, 18, 'p'); fill(g, 44, 12, 3, 14, 'p'); fill(g, 42, 12, 3, 2, 'p'); fill(g, 5, 12, 4, 2, 'p'); // 서쪽 산책로·동쪽 휴식 공간 연결
    fill(g, 0, 31, 50, 1, 'h'); fill(g, 0, 0, 1, 32, 'h'); fill(g, 49, 0, 1, 32, 'h');
    fill(g, 7, 0, 1, 12, 'h'); fill(g, 7, 15, 1, 6, 'h'); fill(g, 42, 0, 1, 12, 'h'); fill(g, 42, 15, 1, 6, 'h');   // 배경판 양옆 울타리(가운데 12~14행은 통로)
    fill(g, 7, 21, 12, 1, 'h'); fill(g, 31, 21, 12, 1, 'h');                // 배경판 아래(가운데 19~30열은 남쪽으로 열림)
    fill(g, 16, 25, 4, 7, 'p');                                              // v12: 운동장 정문 길(도입부에서 A가 들어오는 곳)
    return g;
  };
  MAPS.playground.blocks = (MAPS.playground.blocks || []).concat([[0, 0, 7, 5.4], [43, 0, 7, 5.4]]);
  /* ================= v13 운동장 전면 재설계 =================
     일반적인 학교 운동장: 본관(위) → 앞마당 → 북쪽 부스 거리 → 가로로 긴 타원형 육상 트랙(4레인) → 트랙 안 축구장
     → 축구장 북쪽 터치라인 쪽 메인 무대(관람석·무대 뒤 준비 공간) → 남쪽 부스 거리 → 정문.
     바닥(잔디·트랙·축구장 표시·포장·그림자)은 assets/map_backgrounds/playground_v13.png 한 장(tools/build_playground_v13.py).
     좌표는 모두 이 맵 기준(72×64칸). 부스는 트랙을 막지 않고, 입구 앞에 대기 공간을 둔다. */
  const PG13 = { W: 72, H: 64, door: [36, 8.0], board: [40.6, 7.2] };
  const trees13 = [];
  [[0.2, 7.6, 'orange'], [0.2, 13.8, 'red'], [0.4, 20.2, 'yellow'], [0.2, 26.6, 'green'], [0.4, 33.0, 'orange'], [0.2, 39.4, 'red'], [0.4, 45.8, 'yellow'], [0.2, 52.4, 'green'], [0.6, 58.6, 'orange'],
   [68.8, 7.6, 'yellow'], [68.6, 13.8, 'green'], [68.8, 20.2, 'red'], [68.6, 26.6, 'orange'], [68.8, 33.0, 'yellow'], [68.6, 39.4, 'green'], [68.8, 45.8, 'red'], [68.6, 52.4, 'orange'], [68.4, 58.6, 'yellow'],
   [4.6, -0.8, 'red'], [8.6, 0.6, 'orange'], [12.8, -0.4, 'yellow'], [55.4, -0.4, 'green'], [59.4, 0.6, 'red'], [63.6, -0.8, 'orange'],
   [24.6, 57.6, 'yellow'], [44.6, 57.8, 'orange'], [6.0, 58.2, 'red'], [62.6, 58.0, 'green']].forEach(([x, y, leaf]) =>
    trees13.push({ p: 'tree', x, y, w: 3, h: 4, o: { leaf }, col: [x + 1.1, y + 3.3, 0.8, 0.6] }));
  MAPS.playground = {
    name: '학교 축제 운동장', w: PG13.W, h: PG13.H, plateKey: 'bg:playground13', theme: {}, particles: 'leaves',
    build() {
      const g = grid(72, 64, 'g');
      fill(g, 4, 7, 64, 4, 'p'); fill(g, 4, 10, 64, 8, 'p'); fill(g, 4, 48, 64, 9, 'p'); fill(g, 33, 57, 6, 7, 'p');
      fill(g, 0, 0, 1, 64, 'h'); fill(g, 71, 0, 1, 64, 'h'); fill(g, 0, 63, 33, 1, 'h'); fill(g, 39, 63, 33, 1, 'h');
      return g;
    },
    blocks: [[18, 0, 36, 6.6], [4, 0, 14, 3.2], [54, 0, 14, 3.2]],
    props: (ev) => {
      const f = G.state && G.state.flags || {}, trophy = !!f.trophyBack;
      return [
        // 본관(바닥판에 그려져 있음: 이름 현수막만)
        { p: 'facade', x: 18, y: 0, w: 36, h: 7, layer: 'floor', inPlate: true, label: { t: '학교 축제', x: 36, y: 1.97, size: 18, color: '#c74a6a' } },
        { id: 'pg_door', inter: { id: 'pg_door', kind: 'door', name: '본관으로 들어가기', to: 'hallway', spawn: [21, 15.1, 3], rect: [34.4, 6.2, 3.2, 0.5] } },
        { p: 'board', x: 40.6, y: 7.2, w: 5, h: 3.25, col: [41.0, 9.7, 4.2, 0.75], inter: { id: 'pg_board', kind: 'look', name: '축제 안내판' } },
        ...trees13,
        // 앞마당 가로등(첫 두 개 사이에 만국기)
        { p: 'lamp', x: 27.4, y: 6.4, w: 1, h: 3.5, col: [27.6, 9.5, 0.6, 0.4] }, { p: 'lamp', x: 43.6, y: 6.4, w: 1, h: 3.5, col: [43.8, 9.5, 0.6, 0.4] },
        { p: 'lamp', x: 6.0, y: 6.6, w: 1, h: 3.5, col: [6.2, 9.7, 0.6, 0.4] }, { p: 'lamp', x: 65.0, y: 6.6, w: 1, h: 3.5, col: [65.2, 9.7, 0.6, 0.4] },
        { p: 'planter', x: 20.4, y: 8.0, w: 2, h: 1.5, col: [20.4, 8.2, 2, 1.3] }, { p: 'planter', x: 49.6, y: 8.0, w: 2, h: 1.5, col: [49.6, 8.2, 2, 1.3] },
        // ── 북쪽 부스 거리(트랙 위쪽 직선 바깥): 체험 · 고리 던지기 · (본관 길) · 같은 모양 찾기 · 운영본부
        { p: 'booth', x: 8, y: 10, w: 8, h: 6.5, o: { kind: 'craft', awn: '#3b6fd8' }, col: [8.2, 12.6, 7.6, 2.3], label: { t: '별 키링 체험 부스', x: 12, y: 12.28, size: 9, color: '#3a3a6a' }, inter: { id: 'pg_booth1', kind: 'door', name: '체험 부스 들어가기', to: 'booth_craft', spawn: [12, 12.3, 3], rect: [11.3, 15.6, 1.4, 0.6] } },
        { p: 'booth', x: 19, y: 10, w: 8, h: 6.5, o: { kind: 'ring' }, col: [20.9, 12.3, 6.0, 4.0], label: { t: '고리 던지기', x: 23, y: 10.66, size: 9, color: '#a8402a' }, inter: { id: 'pg_booth3', kind: 'door', name: '고리 던지기 부스 들어가기', to: 'booth_ring', spawn: [12, 12.3, 3], rect: [19.5, 15.6, 1.2, 0.6] } },
        { p: 'booth', x: 45, y: 10, w: 8, h: 6.5, o: { kind: 'match' }, col: [45.3, 12.6, 7.4, 2.3], label: { t: '같은 모양 찾기', x: 49, y: 16.28, size: 8, color: '#fff4dc' }, inter: { id: 'pg_booth4', kind: 'door', name: '같은 모양 찾기 부스 들어가기', to: 'booth_match', spawn: [11, 12.3, 3], rect: [48.2, 15.6, 1.6, 0.6] } },
        { p: 'infoTent', x: 56, y: 11.2, w: 6, h: 4.5, col: [56.3, 13.6, 5.4, 1.8], label: { t: '축제 운영본부', x: 59, y: 14.76, size: 8, color: '#20367a' }, inter: { id: 'pg_info', kind: 'look', name: '축제 운영본부' } },
        { p: 'queue', x: 9.0, y: 16.2, w: 2, h: 1, col: [9.1, 16.9, 1.8, 0.2] }, { p: 'queue', x: 13.4, y: 16.2, w: 2, h: 1, col: [13.5, 16.9, 1.8, 0.2] },
        { p: 'queue', x: 21.6, y: 16.2, w: 2, h: 1, col: [21.7, 16.9, 1.8, 0.2] }, { p: 'queue', x: 45.8, y: 16.2, w: 2, h: 1, col: [45.9, 16.9, 1.8, 0.2] }, { p: 'queue', x: 50.4, y: 16.2, w: 2, h: 1, col: [50.5, 16.9, 1.8, 0.2] },
        { p: 'balloons', x: 17.4, y: 12.6, w: 1, h: 2.2 }, { p: 'balloons', x: 43.6, y: 12.4, w: 1, h: 2.2 }, { p: 'balloons', x: 62.8, y: 13.2, w: 1, h: 2.2 },
        // ── 메인 무대: 축구장 북쪽 터치라인 가운데, 관객(남쪽)을 바라봄. 뒷부분(배경막)과 앞부분(무대 바닥·계단)을 나눠 깊이 정렬
        { p: 'stageBack', x: 29, y: 23.0, w: 14, h: 7, col: [29.2, 24.4, 13.6, 5.2], label: { t: '가을 축제', x: 36, y: 24.78, size: 9, color: '#ffe9a8' } },
        { p: 'stageFront', x: 29, y: 29.6, w: 14, h: 4, sortAt: 29.6, col: [29.4, 29.6, 13.2, 2.8], inter: { id: 'pg_stage', kind: 'look', name: '축제 무대', rect: [31, 33.4, 10, 0.5] } },
        { id: 'pg_stair_l', col: [29.6, 32.4, 2.4, 1.2] }, { id: 'pg_stair_r', col: [40.0, 32.4, 2.4, 1.2] },
        ...(trophy ? [{ p: 'stageTrophy', x: 35, y: 27.9, w: 2, h: 2.5, sortAt: 30.7 }] : []),
        { p: 'stagePillar', x: 27.4, y: 25.2, w: 1.5, h: 5.5, col: [27.7, 30.0, 0.9, 0.7] }, { p: 'stagePillar', x: 43.1, y: 25.2, w: 1.5, h: 5.5, col: [43.4, 30.0, 0.9, 0.7] },
        // 무대 뒤 준비 공간(트랙과 무대 사이 잔디)
        { p: 'prepTent', x: 44.8, y: 21.9, w: 4, h: 3, col: [45.0, 23.8, 3.6, 1.0], inter: { id: 'pg_prep', kind: 'look', name: '무대 뒤 준비 천막' } },
        { p: 'cart', x: 25.6, y: 22.8, w: 2, h: 1.75, col: [25.6, 23.6, 2, 0.9] },
        // 관람석(무대 앞, 가운데 통로를 비움)
        { p: 'seatRow', x: 30.0, y: 36.2, w: 4, h: 1.5, col: [30.0, 36.8, 4, 0.9], inter: { id: 'pg_seats13', kind: 'look', name: '무대 관람석' } }, { p: 'seatRow', x: 38.0, y: 36.2, w: 4, h: 1.5, col: [38.0, 36.8, 4, 0.9] },
        { p: 'seatRow', x: 30.0, y: 38.2, w: 4, h: 1.5, col: [30.0, 38.8, 4, 0.9] }, { p: 'seatRow', x: 38.0, y: 38.2, w: 4, h: 1.5, col: [38.0, 38.8, 4, 0.9] },
        { p: 'chalk', x: 23.8, y: 33.2, w: 1.5, h: 2, col: [23.9, 34.6, 1.3, 0.6], inter: { id: 'pg_chalk', kind: 'look', name: '공연 순서 입간판' } },
        // ── 남쪽 부스 거리(트랙 아래 직선 바깥): 분식 · 포토 + 정문
        { p: 'booth', x: 14, y: 49.2, w: 8, h: 6.5, o: { kind: 'food', awn: '#d8434f' }, col: [14.1, 51.5, 6.1, 4.0], label: { t: '분식 부스', x: 18, y: 49.86, size: 10, color: '#fff4dc' }, inter: { id: 'pg_booth2', kind: 'door', name: '분식 부스 들어가기', to: 'booth_food', spawn: [13, 12.3, 3], rect: [20.3, 54.8, 1.3, 0.6] } },
        { id: 'pg_food_b1', col: [20.2, 51.5, 1.6, 2.6] }, { id: 'pg_food_b2', col: [21.65, 54.1, 0.35, 1.4] },
        { p: 'booth', x: 48, y: 49.2, w: 8, h: 6.5, o: { kind: 'photo' }, col: [48.2, 51.3, 5.5, 4.3], label: { t: '포토 부스', x: 52, y: 50.1, size: 8, color: '#fff4dc' }, inter: { id: 'pg_booth5', kind: 'door', name: '포토 부스 들어가기', to: 'booth_photo', spawn: [11, 12.3, 3], rect: [53.9, 54.9, 1.5, 0.6] } },
        { id: 'pg_photo_b1', col: [53.75, 51.3, 1.75, 2.2] }, { id: 'pg_photo_b2', col: [55.5, 53.5, 0.3, 2.2] },
        { p: 'queue', x: 16.0, y: 55.6, w: 2, h: 1, col: [16.1, 56.3, 1.8, 0.2] }, { p: 'queue', x: 49.4, y: 55.6, w: 2, h: 1, col: [49.5, 56.3, 1.8, 0.2] },
        { p: 'bench', x: 26.6, y: 50.6, w: 3, h: 1.5, col: [26.7, 50.8, 2.8, 1.2], inter: { id: 'pg_walkbench', kind: 'look', name: '쉼터 벤치' } }, { p: 'bench', x: 42.4, y: 50.6, w: 3, h: 1.5, col: [42.5, 50.8, 2.8, 1.2] },
        { p: 'cart', x: 60.0, y: 51.0, w: 2, h: 1.75, col: [60.0, 51.8, 2, 0.9], label: { t: '음료', x: 61, y: 51.55, size: 8, color: '#ffffff' }, inter: { id: 'pg_drinks', kind: 'look', name: '음료 수레' } },
        { p: 'balloons', x: 31.4, y: 52.4, w: 1, h: 2.2 }, { p: 'balloons', x: 40.4, y: 52.4, w: 1, h: 2.2 },
        { p: 'lamp', x: 30.4, y: 54.2, w: 1, h: 3.5, col: [30.6, 57.3, 0.6, 0.4] }, { p: 'lamp', x: 41.2, y: 54.2, w: 1, h: 3.5, col: [41.4, 57.3, 0.6, 0.4] },
        { p: 'gate', x: 33.5, y: 60.4, w: 5, h: 3.5, col: [33.5, 62.5, 0.9, 1.4], label: { t: '가을 축제', x: 36, y: 61.2, size: 9, color: '#a8402a' }, inter: { id: 'pg_gate', kind: 'look', name: '운동장 정문', rect: [34.4, 63.4, 3.2, 0.5] } },
        { id: 'pg_gate_r', col: [37.6, 62.5, 0.9, 1.4] },
        { p: 'fposter', x: 30.8, y: 57.4, w: 2, h: 2.5, col: [31.1, 59.5, 1.4, 0.4], inter: { id: 'pg_poster', kind: 'look', name: '축제 포스터' } },
        { p: 'chalk', x: 39.6, y: 58.0, w: 1.5, h: 2, col: [39.7, 59.4, 1.3, 0.6], label: { t: '안내', x: 40.35, y: 58.65, size: 9, color: '#ffffff' }, inter: { id: 'pg_walksign', kind: 'look', name: '운동장 안내도' } },
        { p: 'bush', x: 2.4, y: 60.6, w: 2, h: 1.5, o: { leaf: 'orange' } }, { p: 'bush', x: 66.0, y: 60.6, w: 2, h: 1.5, o: { leaf: 'green' } },
      ];
    },
    // 시간·사건 단계에 따라 나타나는 인물(when). 사건 전에는 주요 인물이 축제 현장에서 맡은 일을 한다.
    npcs: [
      // 부스 담당자 — 자기 부스 앞에 고정. 문과 줄 사이 통로는 비워 둔다. turns: [방향, 초]를 번갈아 봄
      { id: 'SA', x: 14.6, y: 17.9, dir: 0, turns: [[0, 7], [3, 3], [0, 6], [1, 2.5]] },
      { id: 'C2', x: 25.2, y: 17.3, dir: 0, turns: [[0, 6], [2, 3], [0, 5], [3, 2.5]] },
      { id: 'C5', x: 51.6, y: 17.9, dir: 0, turns: [[0, 7], [3, 2.5], [0, 5], [2, 3]] },
      { id: 'C1', x: 18.7, y: 56.9, dir: 0, turns: [[0, 5], [3, 4], [0, 6], [1, 2.5]] },
      { id: 'C3', x: 52.0, y: 56.9, dir: 0, turns: [[0, 7], [1, 3], [3, 2.5]] },
      { id: 'DY', x: 32.0, y: 41.4, dir: 3 },
      { id: 'T1', x: 55.0, y: 16.4, dir: 0, turns: [[0, 8], [2, 4]] },
      { id: 'T2', x: 6.0, y: 17.5, dir: 2, when: f => !f.introDone },
      { id: 'VS', x: 28.8, y: 17.0, dir: 2, when: () => phaseN() === 1 }, { id: 'VS2', x: 31.2, y: 17.4, dir: 1, when: () => phaseN() === 1 },   // 부스 구경
      { id: 'VS', x: 38.4, y: 41.3, dir: 3, when: () => phaseN() >= 2 }, { id: 'VS2', x: 40.8, y: 41.6, dir: 3, when: () => phaseN() >= 2 },     // 관람석 뒤에서 무대 구경
      { id: 'SY', x: 61.4, y: 17.5, dir: 3, when: f => !f.introDone },
      { id: 'NR', x: 8.6, y: 17.9, dir: 3, when: f => !f.introDone, turns: [[3, 6], [1, 3]] },
      { id: 'MJ', x: 26.4, y: 26.2, dir: 2, when: f => !f.introDone || phaseN() >= 4, turns: [[2, 7], [0, 3]] },
      { id: 'JH', x: 46.9, y: 10.0, dir: 0, when: f => !f.introDone || phaseN() >= 5 },
    ],
    routes: {
      DY: [[32.0, 41.4, 9, 3], [26.2, 39.4, 4, 2], [26.6, 32.2, 5, 2], [26.2, 39.4, 3, 2]], // 관람석 옆 ↔ 무대 옆(운동장 순찰)
      JH: [[46.9, 10.0, 5, 0], [53.4, 10.0, 5, 0]],                                          // 본관 앞마당 청소(현관 앞은 비워 둠)
    },
    lights: { day: { amb: '#fff6ee', list: [] }, eve: { amb: '#7a6a9a', list: [[27.9, 7.2, 70, '#ffd88a'], [44.1, 7.2, 70, '#ffd88a'], [6.5, 7.4, 60, '#ffd88a'], [65.5, 7.4, 60, '#ffd88a'], [36, 28.6, 170, '#ffcf80'], [36, 25.6, 90, '#fff0c0'], [12, 13.6, 70, '#ffd0a0'], [23, 13.6, 60, '#ffe0a0'], [49, 13.6, 70, '#e0c0ff'], [18, 52.6, 80, '#ffc070'], [52, 52.6, 70, '#ffd0e8'], [30.9, 55.0, 60, '#ffd88a'], [41.7, 55.0, 60, '#ffd88a']] } },
  };
  // 사건 뒤 인물들의 자리(시간 단계에 따라 운동장으로 나가기도 함 — 대화·단서는 어디서든 이어짐)
  MAPS.hallway.npcs = MAPS.hallway.npcs.map(n => n.id === 'MJ' ? Object.assign({}, n, { when: f => f.introDone && phaseN() < 4 }) : n.id === 'JH' ? Object.assign({}, n, { when: f => f.introDone && phaseN() < 5 }) : n);
  MAPS.council.npcs = MAPS.council.npcs.map(n => n.id === 'SY' ? Object.assign({}, n, { when: f => !!f.introDone }) : n);
  MAPS.art.npcs = MAPS.art.npcs.map(n => n.id === 'NR' ? Object.assign({}, n, { when: f => !!f.introDone }) : n);
  // 실내 인물 고정 자리와 방향 전환(이동 없음). 복도를 쓰는 지호만 정해진 길을 오간다
  MAPS.hallway.npcs = MAPS.hallway.npcs.map(n => n.id === 'MJ' ? Object.assign({}, n, { x: 13.9, y: 7.4, dir: 0, turns: [[0, 7], [1, 3]] }) : n.id === 'JH' ? Object.assign({}, n, { x: 31.6, y: 10.2 }) : n);
  MAPS.hallway.routes = { JH: [[31.6, 10.2, 5, 0], [26.0, 10.6, 3, 0], [19.6, 9.8, 6, 1], [26.0, 10.6, 3, 0]] };
  MAPS.council.npcs = MAPS.council.npcs.map(n => n.id === 'SY' ? Object.assign({}, n, { dir: 2, turns: [[2, 8], [0, 5]] }) : n); MAPS.council.routes = {};
  MAPS.art.npcs = MAPS.art.npcs.map(n => n.id === 'NR' ? Object.assign({}, n, { dir: 2, turns: [[2, 6], [0, 4]] }) : n.id === 'T2' ? Object.assign({}, n, { turns: [[1, 6], [0, 5]] }) : n); MAPS.art.routes = {};
  // 다른 맵에서 운동장으로 나오는 위치(새 좌표)
  { const o = MAPS.hallway.props; MAPS.hallway.props = ev => o(ev).map(p => p.inter && p.inter.to === 'playground' ? Object.assign({}, p, { inter: Object.assign({}, p.inter, { spawn: [36, 8.2, 0] }) }) : p); }
  MAPS.hallway.build = () => { const g = room(52, 18); fill(g, 0, 16, 52, 1, 'K'); fill(g, 0, 17, 52, 1, 'X'); fill(g, 0, 0, 1, 18, 'X'); fill(g, 51, 0, 1, 18, 'X'); return g; };
  for (const m of ['exhibit', 'council', 'art', 'library']) MAPS[m].build = () => room(36, 22);
  // 방송실 문: 민준에게 구경해도 되는지 물어본 뒤에는 들어갈 수 있음(T.h_broadcast)

  /* ---------------- v11 사건 목표(6단계) ----------------
     목표는 "무엇을, 왜" 해야 하는지만 말한다. 단서의 정답이나 정확한 발견 위치는 말하지 않는다. */
  const GOAL = '학교 축제의 상징인 별의 트로피가 사라졌다. 폐회식이 열리기 전까지 별의 행방과 사건의 진실을 밝혀야 한다.';
  const cnt = ids => ids.filter(has).length;
  /* ---------------- v13 사건 흐름(6단계): 축제와 조사를 번갈아 ----------------
     목표는 무엇을·왜 할지만 말하고, 누가 의심스러운지나 단서의 정확한 위치는 말하지 않는다. 축제 활동은 언제나 선택. */
  const sCnt = ids => ids.filter(said).length;
  const metCount = () => ['SY', 'NR', 'MJ', 'JH'].filter(id => G.state.met && G.state.met[id]).length;
  const STAGES = [
    { title: '축제 입장', goal: '축제를 둘러보고 사람들과 인사한 뒤, 안내판에서 오늘 일정을 확인하자', short: '축제를 둘러보고 안내판에서 일정을 확인하자', why: '행사기획부 일을 마친 이안은 홍보부 하린과 함께, 오늘 폐회식에서 공개될 별의 트로피를 보기로 했다.',
      tasks: () => [['하린과 만나기', flag('prologueDone')], ['축제 둘러보기(선택) — 만난 사람 ' + metCount() + '명', metCount() >= 1 || true, true], ['축제 안내판 확인하기', flag('introDone')]] },
    { title: '사건 발생', goal: '별이 있던 자리를 확인하고, 마지막으로 별을 본 사람이 누구인지 알아보자', short: '별이 있던 자리와, 마지막으로 별을 본 사람을 확인하자', why: '단순한 분실인지 누군가 손을 댄 것인지, 언제까지 별이 있었는지부터 알아야 한다.',
      tasks: () => [['별이 있던 곳의 상태 확인하기', has('c1')], ['오늘 아침 그곳에 드나든 기록 찾기', has('r0') || has('c2')]] },
    { title: '다양한 인물과의 만남', goal: '그 시간 근처에 있었던 사람들을 만나 각자의 이야기를 들어 보자', short: '그 시간 근처에 있었던 사람들의 이야기를 듣자', why: '여러 사람의 기억을 나란히 놓아야 어긋나는 곳이 보인다.',
      tasks: () => [['이야기를 들은 관계자 (' + SUSPECTS.filter(id => Object.keys(STATEMENTS).some(k => STATEMENTS[k].who === id && said(k))).length + '/4)', SUSPECTS.every(id => Object.keys(STATEMENTS).some(k => STATEMENTS[k].who === id && said(k)))], ['개막식 시간의 기록 모으기 (' + cnt(['c2', 'c3', 'c4']) + '/3)', cnt(['c2', 'c3', 'c4']) === 3]] },
    { title: '축제 속 단서 조사', goal: '학교 곳곳에서 진술을 확인할 수 있는 흔적을 찾아보자', short: '학교 곳곳에서 진술을 확인할 흔적을 찾자', why: '말만으로는 알 수 없다. 남겨진 물건과 기록이 말을 뒷받침하는지 봐야 한다.',
      tasks: () => [['흔적과 기록 (' + cnt(['c5', 'c6', 'x2', 'r1', 'r2', 'r3']) + '/6)', cnt(['c5', 'c6']) === 2 && cnt(['r1', 'r2', 'r3', 'x2']) >= 2]] },
    { title: '인물 관계와 진술의 모순', goal: '서로 맞지 않는 말과 기록을 당사자에게 보여 주고, 별에 얽힌 옛 이야기도 알아보자', short: '어긋난 말과 기록을 당사자에게 보여 주고, 별의 옛 이야기도 알아보자', why: '누군가의 말과 남겨진 기록이 다르다면, 그 차이에 이유가 있다.',
      tasks: () => [['증거를 보여 주고 반응 듣기', Object.keys(G.state.flags || {}).filter(k => k.startsWith('shown_')).length >= 3], ['말이 바뀐 사람의 이야기 듣기', has('c8') || said('JH_admit')], ['별의 상징이 만들어진 해의 이야기', has('c7')], ['하린과 의견 나누기' + (!flag('bOpinion') && G.harinWhere && G.harinWhere() ? ' (' + G.harinWhere() + ')' : ''), flag('bOpinion')]] },
    { title: '폐회식 전 최종 추리', goal: '수첩에서 시간표와 진술을 정리하고, 증거를 조합해 진실을 밝히자', short: '수첩을 정리하고 [추리] 탭에서 최종 추리를 제출하자', why: '폐회식이 시작되기 전에 별의 행방과 사건의 진실을 밝혀야 한다.',
      tasks: () => [['핵심 단서 확인 (' + KEYS.filter(has).length + '/8)', ready()], ['최종 추리 제출하기', !!G.state.flags.trophyBack], ['폐회식에서 진실 확인하기', !!G.state.flags.ended]] },
  ];
  // 시간 단계별 축제 소식(단서와 무관, HUD에 한 줄)
  const FEST = [null, '본관 앞마당과 트랙 주변 부스가 문을 열었다.', '무대에서 댄스부·밴드부 리허설이 이어진다. 관람석이 차기 시작했다.', '오후의 축제 — 부스마다 줄이 가장 긴 시간이다.', '폐회식 준비 — 무대 조명이 켜지고 부스들이 정리를 시작했다.', '곧 폐회식. 사람들이 축구장 무대 앞으로 모이고 있다.', '폐회식'];
  // B의 생각(정답이 아니라, 지금까지 모은 것에서 떠오르는 질문들)
  // v13 최종 추리: 용의자 · 행동 · 모순(진술+증거) · 시간 순서 · 이유와 증거 조합. 제출 전까지는 맞고 틀림을 알려 주지 않는다.
  const DEDUCE13 = {
    suspects: [['SY', '학생회장 서윤'], ['NR', '미술부장 나리'], ['MJ', '방송부장 민준'], ['JH', '1학년 지호'], ['OUT', '외부에서 온 방문객']],
    actions: [
      ['key', '개막식으로 본관이 빈 사이, 정식 열쇠를 대여해 진열장을 열고 남색 천에 싸서 미술실로 옮겼다'],
      ['ribbon', '아침 리본 교체 때 진열장에서 꺼내 무대 장식 상자에 숨겼다'],
      ['music', '음악이 나가던 3분 동안 방송실을 나와 전시실 자물쇠를 따고 꺼냈다'],
      ['mop', '청소하다 진열장을 열고 꺼내 청소 도구함에 숨겼다'],
      ['glass', '유리를 깨고 꺼낸 뒤 새 유리로 갈아 끼웠다'],
    ],
    events: [['seen', '출입 기록부에 "별 이상 없음"이 적힘'], ['open', '개막식이 시작되어 모두 운동장에 모임'], ['key', '진열장 열쇠가 대여됨'], ['bundle', '남색 천 보따리가 미술실 쪽으로 옮겨짐'], ['ret', '진열장 열쇠가 반납됨']],
    motives: [
      ['sell', '트로피를 몰래 팔기 위해서'],
      ['ruin', '축제를 망치고 싶어서'],
      ['repair', '흔들리는 받침대를 고치고, 잊혀진 약속의 문구를 폐회식에서 공개하려고'],
      ['praise', '자신이 트로피를 찾은 척해서 칭찬받으려고'],
      ['grudge', '폐회식 순서가 마음대로 바뀌는 데 불만을 품고'],
    ],
    // 판정(제출했을 때만 씀)
    check(a) {
      const okS = a.suspect === 'SY', okA = a.action === 'key';
      const okC = (a.stmt === 'SY_alibi' && ['c3', 'c2', 'c8'].includes(a.ev)) || (a.stmt === 'SY_key' && ['c2', 'c8'].includes(a.ev));
      const okO = (a.order || []).join() === 'seen,open,key,bundle,ret';
      const ev = a.evs || [], okM = a.motive === 'repair' && ev.length === 3 && ev.includes('c6') && ev.includes('c7') && ev.some(id => ['c5', 'x3', 'x4', 'x1', 'r3'].includes(id));
      return okS && okA && okC && okO && okM;
    },
  };
  function quest() {
    let n = STAGES.findIndex(s => s.tasks().some(t => !t[1]));
    if (n < 0) n = STAGES.length - 1;
    const s = STAGES[n];
    return { n: n + 1, total: STAGES.length, title: s.title, goal: s.goal, short: s.short || s.goal, why: s.why, tasks: s.tasks(),
      list: STAGES.map((x, i) => ({ n: i + 1, title: x.title, done: x.tasks().every(t => t[1]) })) };
  }
  function objective() { return quest().goal; }
  /* 좌측 상단 미션 UI 문구(표시 전용). STAGES의 목표·조건·순서는 그대로 두고,
     아직 끝나지 않은 첫 단계 하나만 "어디서 무엇을" 짧게 보여 준다. 배경 설명과 나머지 할 일은 수첩 [사건]에 있다.
     원래 미션이나 대사에 나오지 않은 장소·인물은 새 힌트가 되므로 적지 않는다. */
  const CHAPTER = { 3: '인물과의 만남', 4: '단서 조사', 5: '진술의 모순', 6: '최종 추리' }; // 긴 단계 이름만 줄임
  const EVE_GOAL = ['복도 오른쪽에서 하린 찾기', '복도 오른쪽에서 하린 찾기', '하린과 학생회실로 가기', '탁자 위 별의 트로피 챙기기', '별의 트로피를 전시실 진열장에 넣기', '진열장이 잠겼는지 확인하기', '복도 아래쪽 문으로 하교하기'];
  function mission() {
    const Q = quest(), i = Q.tasks.findIndex(t => !t[1]), f = G.state.flags, n = (a, b) => ` (${a}/${b})`;
    const TEXT = {
      1: () => !isNew() ? ['하린과 만나기', '', '안내판에서 축제 일정 확인하기'][i] : EVE_GOAL[eveN()] || (heard() ? '학생회실로 가서 이야기 듣기' : '하린과 축제 둘러보기'),
      2: () => ['전시실에서 진열장 살펴보기', '오늘 아침 전시실 출입 기록 찾기'][i],
      3: () => ['관계자 이야기 듣기' + n(SUSPECTS.filter(id => Object.keys(STATEMENTS).some(k => STATEMENTS[k].who === id && said(k))).length, 4), '개막식 시간의 기록 모으기' + n(cnt(['c2', 'c3', 'c4']), 3)][i],
      4: () => '학교 곳곳의 흔적·기록 찾기' + n(cnt(['c5', 'c6', 'x2', 'r1', 'r2', 'r3']), 6),
      5: () => ['관계자에게 증거 보여 주기' + n(Object.keys(f).filter(k => k.startsWith('shown_')).length, 3), '말이 바뀐 사람의 이야기 듣기', '별이 만들어진 해의 이야기 찾기', (G.harinWhere && G.harinWhere() ? G.harinWhere() + '에서 ' : '') + '하린과 의견 나누기'][i],
      6: () => ['남은 핵심 단서 찾기' + n(KEYS.filter(has).length, 8), '수첩 [추리] 탭에서 최종 추리하기', '폐회식에서 진실 확인하기'][i < 0 ? 2 : i],
    };
    return { chapter: CHAPTER[Q.n] || Q.title, time: clock().t, goal: TEXT[Q.n]() || Q.short };
  }
  // v13 축제 시간 단계: 사건 진행에 맞춰 흐름(놓쳐서 영영 못 얻는 단서는 없음)
  const PHASES = [null, { t: '09:40', n: '축제 시작' }, { t: '11:00', n: '공연 준비' }, { t: '13:30', n: '오후의 축제' }, { t: '16:00', n: '폐회식 준비' }, { t: '16:40', n: '폐회식 직전' }, { t: '17:00', n: '폐회식' }];
  function phaseN() {
    const f = (G.state && G.state.flags) || {};
    if (f.trophyBack) return 6; if (!f.introDone) return 1;
    const n = quest().n; return n <= 3 ? 2 : n === 4 ? 3 : n === 5 ? 4 : 5;
  }
  // 부가 활동(선택) — 보상은 점수가 아니라 대화·이벤트, 메인 진행을 막지 않는다
  const SIDE = [
    { id: 'sq_sa', who: 'SA', title: '수아와 별 키링 만들기(체험 부스)', open: () => true },
    { id: 'sq_food', who: 'C1', title: '분식 부스 주문 완성하기', open: () => true },
    { id: 'sq_ring', who: 'C2', title: '고리 던지기 성공하기', open: () => true },
    { id: 'sq_match', who: 'C5', title: '같은 모양 찾기 끝까지 풀기', open: () => true },
    { id: 'sq_photo', who: 'C3', title: '포토 부스에서 기념사진 찍기', open: () => true },
    { id: 'sq_dy', who: 'DY', title: '도윤과 무대 공연 보기', open: () => true },
    { id: 'sq_nr', who: 'NR', title: '나리의 그림 이야기 듣기', open: () => flag('nrMet') },
    { id: 'sq_mj', who: 'MJ', title: '민준의 방송 준비 구경하기', open: () => true },
    { id: 'sq_jh', who: 'JH', title: '지호와 잠깐 쉬어 가기', open: () => true },
  ];
  function ready() { return KEYS.every(has); }


  /* ---------------- 최종 추리 ---------------- */
  // v12 도입부 카메라·이동 지점(운동장 확장 좌표)
  // v13 도입부 카메라·이동 지점(새 운동장 72×64칸)
  const OPENING = {
    pan: [[36, 9.0], [17, 13.6, 1700, 350], [36, 29.0, 1700, 450], [52, 13.6, 1800, 350], [34, 52.6, 1900, 300]],
    gate: [36, 63.7], aStop: [36, 56.4], bFrom: [45.6, 57.2], bStop: [37.4, 56.3], bLead: [36.8, 50.2],
    craft: [16.6, 13.6], food: [26, 52.8], stage: [36, 29.2], starFx: [36, 26.2], poster: [33.2, 58.2],
    barks: [['craft', 12, 17.8, '별 키링 체험 부스! 가운데 입구로 들어가면 직접 만들 수 있대.'], ['ring', 20.2, 17.8, '고리 던지기다! 옆으로 들어가는 입구가 있네.'],
      ['match', 49, 17.8, '같은 모양 찾기 부스래. 눈썰미 대결이다!'], ['food', 21.4, 57.2, '음… 떡볶이 냄새! 분식 부스는 오른쪽 옆으로 들어가.'],
      ['photo', 55, 57.2, '포토 부스! 이따 같이 사진 찍자.'], ['stage', 36, 35.0, '무대가 축구장 안에 있어! 가운데 하얀 받침대 위에 별이 놓인대.'],
      ['track', 12, 33, '트랙 한 바퀴 돌아볼래? 레인이 네 개나 있어.'], ['board', 42.4, 11.2, '이게 축제 안내판이야. 조사 버튼으로 확인해 봐!']],
  };
  const DEDUCE = [
    {
      q: '별의 상징을 가져간 사람은 누구인가?', need: ['c2', 'c4', 'c8'],
      opts: [
        { t: '학생회장 서윤', ok: true, fb: '맞아. 열쇠 대여 기록, 긴 머리 학생의 목격 증언, 그리고 무너진 알리바이가 모두 서윤을 가리키고 있어.' },
        { t: '미술부장 나리', fb: '나리는 보관함을 "학생회에서 맡긴 물건"이라고 했어. 열쇠 대여 기록에도 나리의 이름은 없었지.' },
        { t: '방송부장 민준', fb: '민준은 개막식 내내 방송실에서 방송을 하고 있었어. 큐시트가 그걸 증명해.' },
        { t: '외부에서 온 방문객', fb: '진열장은 열쇠로 열렸고 열쇠는 학생회가 관리해. 외부인이 대여 기록부에 이름을 남기진 않았을 거야.' },
      ],
    },
    {
      q: '잠긴 진열장에서 어떻게 트로피를 꺼냈는가?', need: ['c1', 'c2', 'c3'],
      opts: [
        { t: '유리를 깨고 꺼낸 뒤 새 유리로 교체했다', fb: '유리에도 테두리에도 작업 흔적이 전혀 없었어. 축제 도중에 유리를 갈아 끼울 시간도 없었고.' },
        { t: '개막식으로 본관이 빈 사이, 정식 열쇠를 대여해 열었다', ok: true, fb: '그래. 10:05에 열쇠를 빌리고 10:32에 반납했어. 전교생이 운동장에 모인 개막식 시간이었지.' },
        { t: '진열장 뒤판을 뜯어내고 꺼냈다', fb: '경첩도 뒤판도 멀쩡했어. "강제로 연 흔적 없음"을 다시 떠올려 봐.' },
        { t: '자물쇠를 따고 열었다', fb: '자물쇠에는 긁힌 자국 하나 없었어. 게다가 열쇠 대여 기록이 남아 있잖아.' },
      ],
    },
    {
      q: '왜 트로피를 가져갔는가?', need: ['c5', 'c6', 'c7'],
      opts: [
        { t: '트로피를 몰래 팔기 위해서', fb: '팔 생각이었다면 무거운 받침대를 고칠 이유가 없어. 작업 일지를 다시 봐.' },
        { t: '축제를 망치고 싶어서', fb: '서윤은 "꼭 무대에 다시 올라가야 한다"고 했어. 폐회식 특별 순서까지 준비하고 있었고.' },
        { t: '흔들리는 받침대를 고치고, 잊혀진 약속의 문구를 폐회식에서 공개하려고', ok: true, fb: '정답. 받침대 수리 기록, 은색 퍼티, 그리고 1998년의 약속 — 모든 단서가 하나로 이어져.' },
        { t: '자신이 트로피를 찾은 척해서 칭찬받으려고', fb: '그랬다면 수리 기록에 이니셜을 남기지도, 기록집을 빌려 읽지도 않았겠지.' },
      ],
    },
  ];

  /* ---------------- 대화 ---------------- */
  // 단계 형식: ['화자','대사','표정'] / {c:[{t,s,if}]} / {clue} / {test:[화자,내용]} / {fn} / {emote:[대상,종류]}
  const T = {};
  // ── 새 게임 프롤로그(1회): 축제 분위기 → A와 B → 별의 상징 배경지식 → 안내판 튜토리얼
  //    범인·옮긴 이유·받침대 수리·밑면 문구는 여기서 말하지 않는다.
  // ── v12 새 도입부(새 게임 1회): 축제 전경 → A 도착 → B와 만남 → 별의 상징(대화·무대·포스터) → 직접 이동
  //    긴 검은 화면 설명 없음. 범인·옮긴 이유·받침대 수리·밑면 문구는 말하지 않는다. 연출은 main.js G.op.*
  T.opening = () => [
    { fn: () => G.op.panorama() },
    ['A', '와… 배치도로만 보던 부스들이 다 채워지니까 느낌이 완전히 다르네.'],
    { fn: () => G.op.lookAround() },
    { fn: () => G.op.bArrive() },
    ['B', '이안아! 여기야!', 'smile'],
    ['A', '하린아. 홍보부 일은 끝났어?'],
    ['B', '포스터랑 안내문은 아침에 다 붙였지! 행사기획부도 개막식까지였잖아. 이제 축제 끝날 때까지 마음껏 돌아다니는 거야!', 'smile'],
    ['A', '동선대로 사람들이 잘 다니는지도 볼 겸… 먼저 어디부터 갈까?'],
    { fn: () => G.op.showBooths() },
    ['B', '별 키링 만드는 체험 부스도 있고, 맛있는 분식도 있어! 그리고 17시에는 폐회식도 열린대.', 'smile'],
    ['B', '참, 오늘 폐회식에서 별의 상징을 공개한대.', 'normal'],
    ['A', '별의 상징?'],
    { fn: () => G.op.showStar() },
    ['B', '1998년 선배들이 만든 우리 학교의 상징이래. 매년 축제 마지막에 공개하는 전통이었는데, 요즘은 제대로 기억하는 사람이 별로 없대.', 'normal'],
    ['B', '평소엔 본관 전시실 진열장 안에만 있어서, 가까이서 본 사람도 별로 없고.', 'normal'],
    { fn: () => G.op.showPoster() },
    ['A', '그럼 오늘은 그 별을 다시 모두에게 보여 주는 날이네.'],
    ['B', '맞아! 포스터에도 내가 별을 제일 크게 넣었어. 이번에는 우리가 직접 보자.', 'smile'],
    { fn: () => G.op.back() },
    ['B', '오늘 일정은 본관 입구 옆 초록 안내판에 다 적혀 있어. 먼저 확인하러 가자!', 'smile'],
    { keep: true, fn: () => { G.op.finish(); setF('prologueDone'); G.guide(); } },
  ];
  T.prologue = T.opening; // 예전 이름 호환
  T.intro = T.opening; // 예전 이름 호환

  // ── 사건 시작: 프롤로그 뒤 처음 안내판을 조사했을 때(1회)
  T.board_incident = () => [
    { fn: () => G.sfx('paper') },
    ['A', '축제 안내판이다. 오늘 일정은…'],
    ['SYS', '10:00 개막식 (운동장)\n12:00 동아리 공연 · 15:00 부스 운영 마감\n17:00 폐회식 — 학교의 상징 \'별의 상징\' 공개!'],
    ['B', '봐, 폐회식이 올해 축제의 하이라이트야. 1998년 선배들이 남긴 별을 다 같이 보는 거지!', 'smile'],
    { fn: () => G.sfx('alert') },
    ['SYS', '[안내 방송] "운영본부에서 알려드립니다. 전시실에 전시되어 있던 \'별의 상징\'이 사라졌다는 신고가 접수되었습니다. 개막식이 끝난 뒤 확인했을 때 진열장이 비어 있었다고 합니다. 보신 분은 학생회로 알려 주세요."'],
    { emote: ['B', '!'] },
    ['B', '잠깐… 별의 상징이 없어졌다고?', 'surprise'],
    ['A', '폐회식에서 공개한다고 했잖아.'],
    ['B', '잠긴 유리 진열장 안에 있었는데, 개막식 끝나고 보니까 텅 비어 있었대.', 'worry'],
    { fn: () => G.teacherCome && G.teacherCome() },
    ['T1', '이안, 하린! 마침 잘 만났다.', 'serious'],
    ['T1', '방송 들었지? 학교에서는 우선 분실 신고로 받아 두었는데… 잠긴 진열장이라 나도 마음에 걸리는구나.', 'worry'],
    ['T1', '너희가 전시 공간 배치랑 일정 준비에 참여했으니 당시 상황을 가장 잘 알겠구나. 오늘 아침 준비 과정과 일정을 확인해 줄 수 있겠니?', 'normal'],
    ['A', '…네. 진열장이 잠겨 있었다면, 먼저 현장부터 확인해 볼게요.'],
    ['B', '저도요! 홍보부라 누가 어디서 뭘 하는지는 제가 제일 잘 알걸요?', 'smile'],
    ['T1', '고맙다. 다만 확인되지 않은 사실로 누군가를 의심하지는 말자. 알게 된 건 너희 눈으로 직접 확인하고, 필요하면 운영 본부로 오렴.', 'serious'],
    { fn: () => G.teacherGo && G.teacherGo() },
    ['B', '학생회 일이니까 우리가 하는 게 맞지. …난 벌써 짚이는 데가 있는 것 같기도 하고!', 'serious'],
    ['A', '아직 확신할 수는 없어. 우리가 직접 확인한 사실부터 정리해 보자. 본관 1층 전시실이야.'],
    ['B', '그럼 따로 돌아 보자! 영상 통화는 켜 둘게. 네가 보는 건 나한테도 보여 줘.', 'smile'],
    ['A', '좋아. 난 전시실부터 볼게.'],
    ['B', '난 본관 복도 쪽! 뭐 있으면 바로 말할게.', 'smile'],
    { fn: () => { setF('split'); setF('introDone'); G.objectiveToast(); } },
  ];

  T.B = () => {
    const steps = [];
    const k = KEYS.filter(has).length, here = G.map && G.map.id;
    const H = harin(), spot = H && G.harinSpot ? H.pts[G.harinSpot()] : null; // 조사 지점에 멈춰 있을 때만
    if (spot) steps.push(['B', spot.talk, 'normal']);
    if (ready()) steps.push(['B', '모을 수 있는 건 거의 다 모은 것 같아. 수첩에서 하나씩 정리해 보자.', 'smile']);
    else if (!flag('introDone')) steps.push(['B', pick(['떡볶이 냄새 좋다… 안내판 보고 나서 꼭 먹자!', '오늘 날씨 최고야. 축제 하기 딱 좋은 날!', '저기 풍선 봐! 체험 부스에서 나눠 주는 걸까?']), 'smile']);
    else if (k >= 5) steps.push(['B', pick(['열쇠, 시간, 남색 천… 사람마다 말이 조금씩 달라.', '시간표를 보면 비어 있는 시간이 보일지도 몰라.', '한 사람만 보지 말고, 모두의 말을 나란히 놓아 보자.']), 'serious']);
    else if (k >= 2) steps.push(['B', pick(['단서가 하나씩 모이고 있어.', '그 시간에 다들 어디 있었는지부터 정리해 보자.', '사소한 것도 놓치지 말자.']), 'normal']);
    else steps.push(['B', pick(['다음엔 어디를 조사해 볼까?', '사소한 것도 놓치지 말자.', '뭔가 이어질 것 같은데…']), 'normal']);
    const place = { exhibit: '전시실은 왠지 공기가 차가워. 별이 없으니까 더 그래.', council: '학생회실… 서윤이 자리는 언제 봐도 제일 깔끔하다.', art: '미술실 냄새, 난 좋아. 뭔가 만드는 사람들의 냄새야.', library: '도서관은 조용해서 목소리를 낮추게 돼.', hallway: '복도에 아무도 없으니까 발소리가 크게 울려.' }[here];
    if (place && flag('introDone') && !spot) steps.push(['B', place, 'normal']);
    steps.push({
      c: [
        { t: '뭐 좀 찾았어?', if: () => !!harin(), s: H ? H.report : [] },
        { t: '지금까지 정리해 줘', s: [['B', '지금은 "' + quest().title + '" 단계야. ' + objective() + '.', 'normal'], ['B', '핵심 단서 ' + KEYS.filter(has).length + '/8개, 들은 진술은 ' + Object.keys(G.state.says || {}).length + '개야. 수첩에서 자세히 볼 수 있어.', 'normal']] },
        { t: '하린이 생각은 어때?', if: () => flag('introDone'), s: [{ fn: () => G.pushSteps(T.bOpinion()) }] },
        { t: '최종 추리를 시작하자!', if: ready, s: [{ fn: () => G.openDeduction() }] },
        { t: '아니야, 계속 조사하자', s: [] },
      ],
    });
    return steps;
  };
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  // 운동장
  T.pg_board = () => !flag('introDone') ? T.board_incident() : [['A', '축제 안내판이다.'], ['SYS', '"17:00 폐회식 — 학교의 상징 \'별의 상징\' 공개!\n1998년 선배들이 남긴 트로피를 만나 보세요."'], ['B', '올해 축제의 하이라이트였는데…', 'worry']];
  T.pg_stage = () => !flag('introDone') ? [['A', '폐회식 무대다. 가운데 하얀 받침대에 별의 상징이 놓일 예정이래.'], ['B', '17시에 여기서 공개된대. 앞자리에서 꼭 보자!', 'smile']] : G.state.flags.trophyBack ? [['A', '별의 상징이 무대 위에서 빛나고 있다.']] : [['A', '폐회식 무대다. 가운데 하얀 받침대에 별의 상징이 놓일 예정이었지.'], ['B', '지금은 텅 비어 있네. 폐회식까지 꼭 찾아야 해!', 'serious']];
  T.pg_booth1 = () => [['A', '"별 모양 키링 만들기" 체험 부스다. 반짝이는 별 장식이 가득하다.']];
  T.pg_booth2 = () => [['A', '떡볶이 냄새가 난다…'], flag('introDone') ? ['B', '사건 해결하고 같이 먹자!', 'smile'] : ['B', '안내판 보고 나서 꼭 같이 먹자!', 'smile']];
  T.pg_chalk = () => [['SYS', '입간판: "★ 별의 상징 공개 17:00 ★ 놓치지 마세요!"']];
  T.SA = () => [
    ['SA', '어서 와! 별 키링 만들어 볼래?', 'smile'],
    {
      c: [
        { t: '개막식 때 여기 있었어?', s: [['SA', '아니~ 10시엔 다들 운동장 가운데로 모였어. 부스도 다 비었었지.', 'normal'], ['SA', '본관 쪽엔 아무도 없었을걸?', 'normal']] },
        { t: '별의 상징에 대해 알아?', s: [['SA', '1998년 선배들이 직접 만든 거래. 왜 별 모양인지는 아무도 모르더라.', 'normal']] },
        { t: '부스 준비는 어땠어?', s: [['SA', '키링 재료만 삼백 개! 별 모양 틀은 미술부가 같이 만들어 줬어.', 'smile'], ['SA', '반짝이 구슬이 자꾸 굴러가서 하루 종일 줍고 있어. 그래도 손님들이 좋아하니까 괜찮아!', 'smile'],
          ...(flag('introDone') ? [['SA', '사건 얘기가 돌고 나서도… 다들 끝까지 축제는 즐기자는 분위기야.', 'normal'], ['SA', '그러니까 너희도 너무 무리하지 마. 다 끝나면 키링 하나씩 만들어 줄게.', 'smile']] : [])] },
        { t: '개막식 방송 기억나?', if: () => flag('introDone'), s: [say('SA_music'), ['SA', '응, 부스 정리하면서 들었어. 방송은 한 번도 안 끊겼어. 중간에 음악만 3분쯤 나왔고, 회장 대신 부회장이 인사했지.', 'normal']] },
        { t: '다음에 올게', s: [['SA', '키링 재료는 넉넉하니까 언제든 와!', 'smile']] },
      ],
    },
  ];
  const dyMore = () => ({ c: [
    { t: '오늘 공연은 어땠어?', s: [['DY', '밴드부 무대 최고였어! 마지막 곡에서 운동장 전체가 같이 뛰었다니까.', 'smile'], ['DY', '폐회식 땐 다 같이 교가를 부른대. 난 맨 앞에서 볼 거야.', 'smile']] },
    { t: '개막식 땐 어디 있었어?', if: () => flag('introDone'), s: [say('DY_nr'), ['DY', '무대 맨 앞줄! 나리가 현수막 끈 묶느라 계속 무대 위에 있었어. 내가 아래서 끈도 잡아 줬다니까.', 'smile'], say('DY_sy'), ['DY', '서윤이는 처음엔 무대 옆에 있었는데… 인사 순서 때쯤엔 안 보였어. 부회장이 대신 나오더라.', 'normal']] },
    { t: '고마워, 또 올게', s: KEYS.filter(has).length >= 4 ? [['DY', '너희 아까부터 진지하더라. 무대 쪽 일이면 언제든 물어봐!', 'normal']] : [] },
  ] });
  const dyPhase = () => phaseN() >= 4 ? ['DY', '폐회식 리허설 시작했어! 조명 들어오니까 무대가 완전 달라 보여.', 'smile'] : phaseN() === 3 ? ['DY', '점심 먹고 밴드부 공연 봤어. 지금은 댄스부 차례래!', 'smile'] : null;
  T.DY = () => !flag('introDone') ? [['DY', '야, 무대 준비 끝나면 축구장 쪽으로 와 봐! 오늘 공연 라인업 장난 아니래.', 'smile'], ['DY', '나 아침부터 민준이 따라다니면서 스피커 선만 감았어. 체육 행사 지원인데 왜 내가 케이블 담당이냐고~', 'smile'], ['B', '그래서 손에 테이프 자국이 잔뜩이구나!', 'smile'], dyMore()] : has('c1')
    ? [['DY', isNew() ? '트랙 안쪽이랑 무대 뒤까지 한 바퀴 돌았는데 별은 없더라. 외부인이 들고 나간 거 아냐?' : '별의 상징이 사라졌다며? 외부인이 훔쳐 간 거 아냐?', 'normal'], ['A', '진열장엔 억지로 연 흔적이 없었어. 그것만으로 단정할 순 없지만.'], ['DY', '에이, 축제인데 너무 진지하게만 있지 말자! …라고 하기엔 좀 그렇네. 도울 일 있으면 말해.', 'normal'], dyMore()]
    : [['DY', isNew() ? '운동장부터 한 바퀴 돌고 있어! 트랙 안쪽엔 아직 없더라.' : '별의 상징이 사라졌다며? 외부인이 훔쳐 간 거 아냐?', 'normal'], ['DY', '축제라 외부 손님이 엄청 많잖아. 들고 나갔으면 어떡하지?', 'worry'], dyMore()];
  T.VS = () => !flag('introDone') ? [['VS', '이 학교 축제는 처음인데, 장식이 정말 예쁘네요!', 'smile'], ['VS', '동생이 여기 다니거든요. 현수막 글씨도 학생들이 직접 쓴 거래요.', 'normal']]
    : [['VS', '이 학교 축제는 처음인데, 장식이 정말 예쁘네요!', 'smile'], ['VS', '…그런데 아까 방송 들었어요? 트로피가 없어졌다니, 다들 술렁이더라고요.', 'worry'], KEYS.filter(has).length >= 5 ? ['VS', '학생들이 직접 찾고 있다니 멋져요. 폐회식, 기대하고 있을게요.', 'smile'] : ['VS', '그래도 폐회식까지는 남아서 볼 거예요.', 'normal']];
  { const o = T.DY; T.DY = () => { const s = o(), l = dyPhase(); if (l && flag('introDone') && !flag('trophyBack')) s.unshift(l); return s; }; }
  { const o = T.VS; T.VS = () => phaseN() >= 4 && !flag('trophyBack') ? [['VS', '해가 지니까 무대 조명이 켜졌네요. 폐회식 자리 잡으러 가야겠어요.', 'smile'], ['VS', '별이 돌아오면 좋겠는데… 다들 그 얘기예요.', 'worry']] : phaseN() === 3 ? [['VS', '오후가 되니까 부스마다 줄이 엄청 길어요. 고리 던지기는 30분 기다렸어요!', 'smile'], ...o().slice(1)] : o(); }
  T.VS2 = () => !flag('introDone') ? [['VS2', '폐회식에 학교 트로피를 공개한다길래 그때까지 구경 중이에요.', 'smile'], ['VS2', '저기 분식 부스 떡볶이, 줄 설 만해요.', 'smile']]
    : [['VS2', '폐회식에 트로피 공개한다던데… 사라졌다는 소문이 돌던데요?', 'worry'], ['VS2', '그래도 운영하는 학생들은 침착하네요. 무대 준비도 계속하고.', 'normal']];

  // 복도
  T.h_schedule = () => [['A', '축제 일정표다.'], ['SYS', '10:00 개막식 (운동장, 전교생 집합)\n12:00 동아리 공연\n15:00 부스 운영 마감\n17:00 폐회식 — 별의 상징 공개'], ['B', '개막식 땐 전교생이 운동장에 있었겠네. 그동안 본관은 텅 비었겠다.', 'normal']];
  T.h_broadcast = () => [['A', '방송실. "ON AIR" 불이 켜져 있다. 마음대로 들어갈 수는 없다.']];
  T.h_lockers = () => [['A', '학생들의 사물함이다. 남의 사물함을 뒤질 수는 없지.']];
  T.h_thread = () => [['A', '미술실 문 앞 바닥에… 남색 실오라기?'], ['A', '벨벳 천에서 풀린 실 같다.'], { clue: 'x2' }, ['B', '누가 남색 천을 들고 여길 지나간 걸까?', 'normal']];
  // 전시실
  T.ex_case = () => has('c1') ? (has('r1') ? [['A', '다시 봐도 유리와 자물쇠엔 흠집 하나 없다. 바닥의 걸레 자국도 그대로다.']] : [['A', '다시 봐도 유리와 자물쇠엔 흠집 하나 없다.'], ['A', '…그런데 진열장 바로 앞 바닥, 여기만 둥글게 닦여 있어.'], ['A', '유리 아래쪽도 한 부분만 유난히 깨끗해. 다른 곳은 아침 먼지가 그대로인데.'], { clue: 'r1' }, ['B', '누가 여기를 닦았을까? 자국은 이미 말라 있네.', 'normal']]) : [
    ...(isNew() ? [['A', '어제 내가 네모난 자국에 맞춰서 놓은 자리야.'], ['A', '…지금은 그 자국만 남았네. 별도, 받침대도 없어.']]
      : [['A', '이게 별의 상징이 있던 유리 진열장…'], ['A', '안은 텅 비었어. 받침대가 놓였던 네모난 먼지 자국만 남았네.']]),
    { emote: ['A', '!'] },
    ['A', '유리에 금 간 곳도 없고, 자물쇠에도 긁힌 자국이 전혀 없어.'],
    { clue: 'c1' },
    ['B', '깨진 데가 하나도 없네… 그럼 유령? 아니면 벽을 통과하는 도둑?', 'surprise'],
    ['A', '…열렸다가 다시 잠긴 거겠지. 어떻게 열렸는지는 아직 몰라.'],
    ['B', '그럼 열쇠는 누가 갖고 있었는지, 오늘 아침 여기 누가 드나들었는지부터 알아보자!', 'serious'],
  ];
  T.ex_info = () => [['SYS', '전시 안내문: "별의 상징과 원목 받침대 (1998)\n— 그해 축제에 참가한 학생 모두가 함께 만든 트로피"'], ['A', '트로피만이 아니라 받침대까지 같이 사라졌네.'], { clue: 'x1' }, ...(isNew() ? [['A', '어제 들어 봐서 알아. 받침대째 옮기려면 두 손이 다 필요해.'], ['B', '그럼 급하게 뛰어가면서 들 수는 없었겠다.', 'normal']] : [['B', '받침대는 꽤 무거워 보였는데…', 'worry']])];
  T.ex_photo = () => [['A', '1998년 축제 사진이다. 학생들이 별 모양 트로피를 둘러싸고 환하게 웃고 있다.']];
  T.ex_d1 = () => [['A', '역대 체육대회 우승 트로피들이다. 하나같이 반짝반짝 닦여 있다.']];
  T.ex_d2 = () => [['A', '오래된 메달과 배지 진열대. 이상한 점은 없다.']];
  T.ex_d3 = () => [['A', '개교 기념 앨범이 펼쳐져 있다. 축제 사진은 2008년이 마지막이네.']];

  // 학생회실
  T.co_log = () => has('c2') ? [['A', '10:05 대여, 10:32 반납… 대여자는 한서윤.']] : [
    ['A', '책상 위에 열쇠 대여 기록부가 있다.'],
    ['SYS', '[오늘] 10:05 전시실 진열장 열쇠\n대여자: 한서윤(학생회장)  /  반납: 10:32'],
    { emote: ['B', '!'] },
    { clue: 'c2' },
    ['B', '대여자 칸에 서윤이 이름이 있어! 그럼 서윤이가…?', 'surprise'],
    ['A', '잠깐. 기록부는 누구나 볼 수 있게 펼쳐져 있었어. 이름이 적혀 있다는 것만으로는 아직 몰라.'],
    ['A', '10시 5분이면… 개막식 도중이야. 우선 시각부터 적어 두자.'],
    ['B', '…응. 그치. 물어보지도 않고 단정하면 안 되지.', 'worry'],
  ];
  T.co_board = () => [['A', '화이트보드에 폐회식 순서가 적혀 있다.'], ['SYS', '17:00 폐회식 — 별의 상징 공개\n(연필로 작게) + 특별 순서(회장) — 오래된 약속?'], { clue: 'x4' }, ['B', '"오래된 약속"…? 뭔가 로맨틱한데! …아, 아닌가?', 'smile'], ['A', '연필로 작게 적었어. 아직 정해지지 않은 순서인가 봐.']];
  T.co_keybox = () => has('c2') ? [['A', '열쇠 보관함. 진열장 열쇠는 제자리에 걸려 있다. 10시 32분에 반납된 그대로다.']] : [['A', '학생회가 관리하는 열쇠 보관함이다. 각 교실과 진열장 열쇠가 걸려 있다.']];
  T.co_shelf = () => [['A', '학생회가 받은 상장과 작은 트로피들이다.']];
  T.co_table = () => [['A', '회의 자료가 흩어져 있다. "축제 운영 매뉴얼", "폐회식 진행안"…'], ['A', '폐회식 진행안의 마지막 장이 빠져 있다.']];
  // 미술실
  T.ar_table = () => has('c5') ? [['A', '남색 벨벳 천 조각과 덜 마른 은색 퍼티.']] : [
    ['A', '물감 자국이 가득한 작업대… 그 위에 남색 천 조각이 있다.'],
    ['A', '부드러운 벨벳이야. 그리고 그 옆엔 은색 금속용 퍼티… 아직 덜 말랐어.'],
    { clue: 'c5' },
    has('c4') ? ['B', '남색 천… 지호가 본 보따리도 남색이었지.', 'surprise'] : ['B', '남색 천에 은색 퍼티라… 여기서 뭘 한 걸까?', 'normal'],
  ];
  T.ar_log = () => has('c6') ? [['A', '"별 트로피 받침대 — 은색 퍼티로 보강. — S.Y."']] : [
    ['A', '작은 책상 위에 미술실 작업 일지가 펼쳐져 있다. 오늘 날짜다.'],
    ['SYS', '"별 트로피 받침대 — 나사 구멍 헐거움, 흔들림 심함.\n은색 퍼티로 보강, 건조 2시간. 폐회식 전 완료 예정. — S.Y."'],
    { emote: ['B', '!'] },
    { clue: 'c6' },
    ['B', 'S.Y.라고 적혀 있어.', 'surprise'],
    ['A', '별 트로피 받침대… 흔들림 심함, 보강. 누군가 받침대를 고치고 있었던 걸까?'],
    ...(isNew() ? [['A', '…그러고 보니 어제 들었을 때, 조금 덜컹거리는 느낌이 있었어. 무거워서 그런 줄만 알았는데.'], ['B', '너도 몰랐던 걸 누가 먼저 알아챘다는 거네.', 'normal']] : []),
  ];
  T.ar_shelf = () => has('r3') ? [['A', '남색 벨벳 롤만 한 폭 짧다. 옆에는 미술부 재단 가위.']] : [['A', '천 보관 선반. 다른 롤은 길쭉한데, 남색 벨벳 롤만 한 폭 잘려 나가 짧아졌다.'], ['A', '롤 옆에 "미술부" 이름표가 붙은 재단 가위가 놓여 있다.'], { clue: 'r3' }, ['B', '미술실 열쇠가 있으면 누구든 쓸 수 있는 가위겠지?', 'normal']];
  T.ar_cab = () => G.state.flags.cabOpen ? [['A', '보관함 안에서 별의 상징이 반짝이고 있다.']] : [
    { fn: () => setF('sawCab') },
    ['A', '자물쇠로 잠긴 커다란 보관함이다.'],
    ['A', '문틈으로… 남색 천 자락이 살짝 삐져나와 있어.'],
    ['B', '안에 뭐가 들어 있는 거지…?', 'normal'],
  ];
  T.ar_easel = () => [['A', '그리다 만 축제 포스터. 커다란 별이 그려져 있다.']];
  T.ar_statue = () => [['A', '석고상이 무표정하게 이쪽을 보고 있다.']];
  // 도서관
  T.li_archive = () => has('c7') ? [['A', '"이 별은 혼자 빛나는 것이 아니라, 함께한 모두의 기억으로 빛난다."']] : [
    ['A', '"학교 역사 자료" 서가. 1998년 축제 기록집이 있다.'],
    ['SYS', '"별의 상징은 그해 축제에 참가한 학생 모두가 함께 만든 트로피다.\n밑면에 약속의 문구를 새기고, 매년 폐회식에서 다 함께 소리 내어 읽었다."'],
    ['A', '그런데 2008년 이후로는 이 전통에 대한 기록이 없어…'],
    ['SYS', '밑면의 문구:\n"이 별은 혼자 빛나는 것이 아니라, 함께한 모두의 기억으로 빛난다."'],
    { clue: 'c7' },
    has('x4') ? ['B', '"약속"… 학생회 화이트보드에도 비슷한 말이 있었던 것 같아.', 'surprise'] : ['B', '트로피를 뒤집어 봐야만 알 수 있는 약속이라니… 다들 잊어버렸겠다.', 'normal'],
  ];
  T.li_photo = () => [['A', '과거 축제 사진들. 1998년 사진 속 학생들이 별 트로피를 뒤집어 밑면을 보여 주며 웃고 있다.']];
  T.li_desk = () => has('x3') ? [['A', '1998 축제 기록집 — 대출: 한서윤.']] : [['A', '도서 대출 기록부다.'], ['SYS', '[1998 축제 기록집]\n대출: 한서윤 (3일 전)  /  반납: 오늘 08:40'], { clue: 'x3' }, ['B', '서윤이가 이 오래된 기록집을 읽었구나. 요즘 바빴을 텐데.', 'normal']];
  T.li_shelf = () => [['A', '문학, 역사, 과학… 빽빽한 책장이다.']];
  T.li_table = () => [['A', '초록색 스탠드가 놓인 열람 테이블. 누군가 공부하던 흔적이 있다.']];
  T.li_globe = () => [['A', '빙글빙글 도는 지구본.']];

  const PAIRS = [
    // 축제 전날
    { a: 'DY', b: 'MJ', map: 'hallway', when: () => pre(), lines: [
      [['DY', '민준아, 이거 왼쪽으로 감아, 오른쪽으로 감아?'], ['MJ', '시계 방향. 어제도 말했어.']],
      [['MJ', '도윤아, 벽에 붙여서 깔아. 사람들 걸려.'], ['DY', '오케이! 테이프 쭉 붙인다!']],
      [['DY', '내일 음악 뭐부터 틀어?'], ['MJ', '9시 40분, 입장곡. 네가 좋아하는 건 12시.']] ] },
    { a: 'NR', b: 'SY', map: 'council', when: () => pre(), lines: [
      [['NR', '서윤아, 별 장식 하나만 더 달면 안 돼?'], ['SY', '열두 개면 충분해. …열세 개까지만.']],
      [['NR', '너 점심은 먹었어?'], ['SY', '…원고 다 보면 먹을게.']],
      [['SY', '나리야, 무대 기둥 별 정말 예뻐.'], ['NR', '그치? 더 말해 봐, 더!']] ] },
    // 축제 당일
    { a: 'C1', b: 'C4', map: 'booth_food', lines: [
      [['C1', '손님, 2분만요! 진짜 2분!'], ['C4', '아까도 2분이라고 하셨는데요…']],
      [['C4', '여기 국물도 리필돼요?'], ['C1', '당연하죠! 우리 할머니가 국물은 아끼는 거 아니랬어요.']] ] },
    { a: 'DY', b: 'VS', map: 'playground', when: f => !!f.introDone, lines: [
      [['VS', '저기, 분식 부스가 어디예요?'], ['DY', '트랙 끝에서 왼쪽이요! 제가 뛰어가 볼까요?']],
      [['DY', '거기 줄은 이쪽으로 서 주세요~!'], ['VS', '아, 여기가 뒤구나. 고마워요!']] ] },
    { a: 'VS', b: 'VS2', map: 'playground', when: f => !!f.introDone, lines: [
      [['VS', '정문 포스터 봤어요? 별이 엄청 크던데.'], ['VS2', '그거 보고 들어왔잖아요, 저.']],
      [['VS2', '키링 만들어 봤어요?'], ['VS', '네! 부스 학생이 엄청 친절하더라고요.']] ] },
    { a: 'SY', b: 'T1', map: 'playground', when: f => !f.introDone, lines: [
      [['SY', '선생님, 개막식은 예정대로 끝났습니다. 폐회식 순서표는 다시 확인할게요.'], ['T1', '수고했다. 너무 혼자 다 하려고 하진 말고.']],
      [['SY', '(무전) 민준아, 폐회식 큐 17시 정각 그대로야. 변경 있으면 바로 알려 줄게.'], ['T1', '방송부랑 시간 맞추는 건 역시 서윤이가 제일 빠르구나.']],
      [['T1', '부스 운영 마감은 15시 그대로지?'], ['SY', '네. 정리 동선은 행사기획부가 짠 대로 갈게요.']] ] },
    { a: 'NR', b: 'T2', map: 'playground', when: f => !f.introDone, lines: [
      [['NR', '선생님, 무대 기둥 별 이 정도 각도면 돼요?'], ['T2', '조금만 더 바깥으로. 수아네 부스 별 틀은 다 갖다줬니?']],
      [['NR', '아까 수아한테 다 넘겼어요! 반짝이도 두 봉지 더!'], ['T2', '그럼 오후엔 미술실 정리 좀 도와주렴.']] ] },
    { a: 'NR', b: 'T2', map: 'art', lines: [
      [['T2', '나리야, 무대용 벨벳 남은 거 몇 롤이니?'], ['NR', '아침에 보니까 한 롤이 짧아졌던데요… 저도 몰라요.']],
      [['NR', '선생님, 가위 이름표 새로 붙일까요?'], ['T2', '그래, 쓴 사람이 적어 두는 칸도 같이.']],
      [['T2', '나리야, 붓은 쓰고 나서 바로 씻으렴.'], ['NR', '지금 막 씻으려고 했어요! …진짜예요!']] ] },
    { a: 'DY', b: 'MJ', map: 'playground', lines: [
      [['MJ', '도윤아, 왼쪽 스피커 선 테이프로 한 번 더 고정해 줘.'], ['DY', '알았어~ 대신 공연 때 맨 앞자리 맡아 줘!']],
      [['DY', '민준아, 케이블 다 감았다! 이번엔 몇 미터야?'], ['MJ', '12미터. …고마워, 덕분에 시간 맞췄다.']] ] },
    { a: 'MJ', b: 'JH', map: 'hallway', lines: [
      [['MJ', '지호야, 방송실 앞 케이블은 밟지 않게 조심해.'], ['JH', '네, 네! 테이프로 붙여 둘게요.']],
      [['JH', '저, 민준 선배… 복도 다 쓸었어요.'], ['MJ', '고마워. 덕분에 방송실 앞이 깔끔하다.']] ] },
    { a: 'MJ', b: 'JH', map: 'hallway', when: f => !!f.introDone, lines: [
      [['MJ', '지호야, 점심은 먹었어?'], ['JH', '아… 선배가 말해 줘서 지금 생각났어요.']],
      [['JH', '저, 제 말이 도움이 될까요…?'], ['MJ', '사실이면 충분해.']] ] },
    { a: 'MJ', b: 'JH', map: 'hallway', when: () => pre(), lines: [
      [['MJ', '지호야, 곧 다섯 시야. 안 가?'], ['JH', '여기만 마저 쓸고요…']] ] },
  ];
  /* ---------------- 결말 대사 ---------------- */
  const END1 = [
    ['NR', '어? 다들 무슨 일이야? 서윤이까지…', 'surprise'],
    ['A', '서윤아. 별의 상징을 옮긴 건 너였지.'],
    ['A', '개막식으로 본관이 비었을 때 정식 열쇠로 진열장을 열었고, 남색 천으로 감싸 이곳 미술실로 옮겼어.'],
    ['A', '흔들리는 받침대를 은색 퍼티로 고치려고. 그리고—'],
    ['A', '트로피 밑면에 새겨진 1998년의 약속을, 폐회식에서 다시 공개하려고 했던 거지?'],
    ['SY', '……', 'sad'],
    ['SY', '…맞아. 전부 맞아.', 'sad'],
    ['SY', '어제 리허설 때 받침대가 흔들리는 걸 봤어. 그대로 무대에 올리면 트로피가 떨어져 부서질 것 같았어.', 'worry'],
    ['SY', '그래서 오늘 아침, 정식 열쇠로 진열장을 열고 트로피를 남색 천에 감싸 여기로 옮겼어.', 'normal'],
    ['SY', '수리하다가 밑면에서 오래된 문구를 발견했어. 폐회식을 준비하면서 기록집에서 글로만 읽었던, 그 잊혀진 약속이 정말 새겨져 있더라.', 'normal'],
    ['SY', '폐회식에서 고친 트로피와 함께 그 약속을 공개하면… 모두에게 선물이 될 거라고 생각했어.', 'smile'],
    ['SY', '그런데 아무에게도 말하지 않고 옮긴 건 내 잘못이야. 다들 걱정시켜서 미안해.', 'sad'],
    ['B', '서윤아… 혼자 다 짊어지지 마. 축제는 다 같이 하는 거잖아! 우리도 학생회인데.', 'smile'],
    ['NR', '하여간 서윤이는~ 그럼 이제 열어도 되지?', 'smile'],
    { fn: () => G.openCabinet() },
    ['SYS', '보관함 안, 남색 천 위에 수리된 별의 상징이 은은하게 빛나고 있다.'],
    { fn: () => G.showInscription() },
  ];
  const END2 = [
    ['SY', '여러분. 오늘 잠시 사라졌던 별의 상징이 돌아왔습니다.', 'normal'],
    ['SY', '그리고 1998년의 선배들이 이 별에 남긴 약속도 함께 돌려드리려 합니다.', 'smile'],
    { fn: () => G.placeTrophy() },
    ['SY', '"이 별은 혼자 빛나는 것이 아니라, 함께한 모두의 기억으로 빛난다."', 'smile'],
    ['NR', '서윤아, 멋있었어! …다음엔 나한테 먼저 말하기다?', 'smile'],
    ['MJ', '17시 4분 12초, 별의 상징 공개. …이건 기록에 꼭 남겨 둬야겠다.', 'smile'],
    ['JH', '저, 정말 빛나요…! 오길 잘했다.', 'smile'],
    ['B', '우리가 찾아낸 거야, 이안아! 우리 둘이 같이!', 'smile'],
    ['A', '…응. 오늘 축제는, 오래 기억에 남겠다.'],
    ['SYS', '운동장을 가득 메운 박수 소리와 함께, 별의 상징이 축제의 밤을 밝혔다.'],
  ];

  /* ---------------- v10 도입부: 검은 화면 · 별의 상징 (의미만 소개, 사건 내용은 말하지 않음) ---------------- */
  const INTRO = [
    { text: '1998년 가을.', star: 0 },
    { text: '그해, 학생들은 학교 축제를 위해 하나의 별을 만들었다.', star: 0.35 },
    { text: '그 별은 한 사람의 것이 아니었다.\n축제에 참여한 모두의 노력과 기억이 담긴 상징이었다.', star: 0.8 },
    { text: '매년 폐회식에서 별을 공개하며, 함께했던 약속을 되새겼다.', star: 0.85, sil: 1 },
    { text: '그러나 시간이 흐르며, 그 의미와 전통은 점점 잊혀 갔다.', star: 0.12, sil: 0 },
    { text: '그리고 오늘, 오랜만에 그 별이 다시 모두 앞에 모습을 드러낼 예정이었다.', star: 1, flare: true },
  ];

  /* ---------------- v10 말풍선(대화창 없이 잠깐 뜨는 한마디) ---------------- */
  const seen = new Set();
  const once = (key, t) => { if (!t || seen.has(key + t)) return null; seen.add(key + t); return t; };
  const BARK = {
    // 맵에 들어갈 때 B의 한마디(장소·진행도에 따라)
    enter(mapId) {
      if (!flag('introDone')) return null;
      const k = KEYS.filter(has).length;
      const t = {
        playground: flag('trophyBack') ? null : ready() ? '모은 게 꽤 많아. 수첩에서 시간표부터 정리해 볼까?' : k >= 2 ? '다들 즐거워 보여. 폐회식 전에 꼭 찾아야 해.' : '운동장은 아직 축제 분위기네… 우리만 마음이 급한 것 같아.',
        hallway: !has('c1') ? '전시실은 저쪽이야. 진열장부터 보자!' : !has('c3') ? '민준이라면 개막식 시간을 분 단위로 기억할 거야.' : !has('c4') ? '복도 끝에서 1학년이 서성이던데… 뭔가 본 걸까?' : '복도가 이렇게 조용하니까 오히려 긴장돼.',
        exhibit: !has('c1') ? '여기가 전시실… 진열장이 정말 텅 비어 있어.' : '다시 봐도 이상해. 억지로 연 흔적이 하나도 없잖아.',
        council: !has('c2') ? '학생회실이야. 열쇠 관리 기록이 어딘가 있을 거야.' : has('c8') ? '서윤이 표정, 아까보다 더 지쳐 보였어.' : '학생회실은 늘 이렇게 정리돼 있구나.',
        art: !has('c5') ? '물감 냄새! 나리네 미술실이야. 박서진 선생님도 자주 계시고.' : !has('c6') ? '미술실에도 남색 천이 있으려나?' : '작업 일지… 누가 여기서 뭘 하고 있었던 걸까.',
        library: !has('c7') ? '도서관이야. 1998년 기록이 남아 있을지도 몰라.' : '잊힌 약속이라… 왠지 마음이 찡해.',
      }[mapId];
      return once('enter:' + mapId, t);
    },
    // 처음 다가갔을 때 그 인물의 한마디
    near(id) {
      if (pre()) return EVE_NEAR[id] ? EVE_NEAR[id]() : null;
      const k = KEYS.filter(has).length, inc = flag('introDone');
      const t = {
        SA: !inc ? '어서 와! 별 키링 만들어 볼래?' : k < 4 ? '트로피 얘기 들었어? 손님들도 다 그 얘기뿐이야.' : '반짝이 구슬이 또 굴러갔어… 앗, 안녕!',
        DY: !inc ? '다음 공연 곧 시작이래! 같이 볼래?' : k < 3 ? '공연은 계속하는데… 다들 트로피 얘기만 해.' : '너희 아까부터 바쁘게 뛰어다니더라. 뭐 알아냈어?',
        VS: !inc ? '학교 축제, 생각보다 훨씬 크네요!' : '사라진 트로피라니, 추리 소설 같아요.',
        VS2: !inc ? '떡볶이 줄이 엄청 길어요.' : '폐회식은 예정대로 한대요?',
        MJ: !has('c3') ? '방송 시간표 확인 중이야. 1분도 틀리면 안 되거든.' : '다음 방송까지 12분. 시간은 정확해야지.',
        JH: !has('c4') ? '아, 저… 저기…' : k < 5 ? '아까는 고마웠어요. 말하길 잘한 것 같아요.' : '서, 선배들! 조사 잘 되고 있어요?',
        NR: !flag('nrMet') ? '어, 왔어? 거기 물감 조심해!' : !has('c6') ? '포스터 마무리 중이야. 별이 반짝여 보이게 하는 게 어렵네~' : '서윤이 요즘 미술실에 자주 오더라… 괜찮은 걸까.',
        SY: !flag('syMet') ? null : has('c8') ? '……' : k >= 2 ? '…아직 조사 중이니?' : null,
      }[id];
      return t || null;
    },
    // 방문객끼리 나누는 이야기
    chat(id) {
      const tb = flag('trophyBack'), inc = flag('introDone');
      const t = id === 'VS' ? (!inc ? '저 무대 장식, 학생들이 직접 만들었대요!' : tb ? '와, 진짜 반짝인다!' : '트로피가 없어졌다던데요…')
        : (!inc ? '부스 다 돌아보고 폐회식 보러 가요.' : tb ? '오길 잘했다, 그치?' : '그래도 폐회식은 한다던데?');
      return once('chat:' + id + ':' + (inc ? 1 : 0), t);
    },
  };

  /* ---------------- v11 부가 활동 · 새 조사 지점 · 방송실 ---------------- */
  // ── v13 용의자 대화(진술은 수첩 [진술]에 시간 단계와 함께 기록). 증거 제시는 '증거를 보여 준다'에서.
  T.MJ = () => {
    if (!flag('introDone')) return [['MJ', '음향 체크 중이야. 원, 투… 무대 스피커 왼쪽이 0.3초 늦게 나오네.', 'serious'], ['MJ', '오늘 방송은 전부 내 담당이야. 폐회식 땐 별 공개 음악도 틀어야 하고.', 'normal'], { fn: () => { G.state.met.MJ = true; } }];
    const k = KEYS.filter(has).length;
    return [
      has('c3') ? (k >= 6 ? ['MJ', '탐정 둘, 거의 다 왔나 보네? 표정이 아까랑 달라.', 'smile'] : ['MJ', '큐시트 다시 필요하면 말해. 기록은 내가 확실하게 관리하니까.', 'normal']) : ['MJ', '조사 시작한 거야? 시작 시각, 11시 정각으로 적어 둘게.', 'normal'],
      { fn: () => { G.state.met.MJ = true; } },
      { c: [
        { t: '개막식 때 상황을 알려 줘', s: [
          ['MJ', '10시부터 20분 동안 개막식. 전교생 운동장 집합 방송을 내가 했지.', 'normal'],
          ['MJ', '10시 5분쯤 "회장 인사" 순서가 부회장으로 바뀌었어. 회장이 무전으로 "급한 일"이라며 자리를 떴거든.', 'serious'],
          say('MJ_cue'), { clue: 'c3' },
          ['MJ', '기억에 의존하기보다는 기록을 확인하는 게 정확할 거야. 시간은 이 큐시트대로야.', 'normal'],
          ['B', '우린 정문에 있어서 하나도 몰랐네. 개막식 한가운데서 자리를 비웠다고…?', 'surprise'],
          ['A', '무슨 일이었는지는 본인한테 들어 봐야 해.'],
        ] },
        { t: '개막식 동안 어디 있었어?', s: [say('MJ_alibi'), ['MJ', '내내 방송실. 문은 잠가 뒀고, 나 말고는 아무도 없었어.', 'normal'], ['MJ', '…혼자였으니 증명할 사람은 없네. 그게 문제라면 문제지.', 'serious']] },
        { t: '폐회식 준비는 어때?', s: [say('MJ_gripe'), ['MJ', '순서가 자꾸 바뀌어. 회장 마음대로. 방송은 1초 단위인데 말이야.', 'serious'], ['MJ', '그래도 별 공개 음악은 내가 제일 공들였어. 꼭 틀고 싶다고.', 'normal']] },
        presentChoice('MJ'),
        { t: '나중에 올게', s: [] },
      ] },
    ];
  };
  T.JH = () => {
    if (!flag('introDone')) return [['JH', '아, 안녕하세요… 1학년 지호예요. 오늘 본관 앞이랑 복도 청소 당번이에요.', 'worry'], ['JH', '축제 날에 청소라니… 그래도 폐회식은 꼭 보고 싶어요.', 'normal'], { fn: () => { G.state.met.JH = true; } }];
    const first = !has('c4');
    return [
      first ? (isNew() ? ['JH', '저, 저기요… 아까 학생회실에서 말하려다가 못 했는데요. 저, 본 게 있어서…', 'worry'] : ['JH', '저, 저기요… 혹시 별의 상징 찾고 계세요? 아까 본 게 있는데…', 'worry']) : said('JH_admit') ? ['JH', '그때 말 못 해서 죄송했어요. 이제 다 말했어요.', 'normal'] : ['JH', '그, 그 남색 천… 정말 소중한 걸 감싼 것 같았어요.', 'worry'],
      { fn: () => { G.state.met.JH = true; } },
      { c: [
        { t: '뭘 봤는지 말해 줄래?', s: [
          ...(first ? [['B', '괜찮아, 천천히 말해. 우리 안 물어.', 'smile']] : []),
          ['JH', '개막식 때 전 복도 청소 당번이라 본관에 있었거든요.', 'normal'],
          ['JH', '저… 확실하진 않은데요.', 'worry'],
          ['JH', '10시 10분쯤, 그때 분명히 누군가 지나갔던 것 같아요. 긴 머리 학생이 남색 천에 감싼 물건을 안고 미술실 쪽으로요. 뒷모습만 봤어요.', 'serious'],
          say('JH_saw'), { clue: 'c4' },
          ['B', '긴 머리에 남색 천… 기억해 두자.', 'normal'],
        ] },
        { t: '개막식 동안 계속 복도에 있었어?', s: [say('JH_alibi'), ['JH', '네, 개막식 내내 혼자 복도를 쓸었어요.', 'normal'], say('JH_onair'), ['JH', '방송실은 내내 ON AIR 불이 켜져 있었고, 문은 한 번도 안 열렸어요.', 'normal']] },
        { t: '오늘 아침 전시실에 들어간 적 있어?', if: () => !said('JH_admit'), s: [say('JH_noexhibit'), ['JH', '전, 전시실엔 들어간 적 없어요…!', 'surprise'], ['B', '(목소리가 떨리네…)', 'normal']] },
        presentChoice('JH'),
        { t: '고마워, 지호야', s: [['JH', '네… 저, 저도 뭔가 더 기억나면 말할게요!', 'smile']] },
      ] },
    ];
  };
  T.SY = () => {
    if (!flag('introDone')) return [['SY', '이안, 하린. 배치 확인은 다 끝났어? 덕분에 진행이 아주 수월해.', 'smile'], ['SY', '너희도 오늘은 좀 즐겨. 폐회식도 꼭 보러 오고.', 'smile'], { fn: () => { G.state.met.SY = true; } }];
    const qs = [
      { t: '개막식 때 어디 있었어?', s: [say('SY_alibi'), ['SY', '행사 진행에 문제가 생기지 않도록 확인하고 있었어. 운동장 무대 옆에서, 처음부터 끝까지.', 'normal']] },
      { t: '진열장 열쇠는 누가 관리해?', s: [say('SY_key'), ['SY', '학생회장인 내가. 어제 행사 준비가 끝난 뒤로는 계속 보관함에 있었어.', 'serious'], say('SY_rule'), ['SY', '학생회 열쇠는 임원만 빌릴 수 있어. 1학년이나 다른 부원에겐 빌려주지 않아.', 'normal']] },
      { t: '별의 상징에 대해 알려 줘', s: [say('SY_star'), ['SY', '…소중한 물건이야. 꼭 무대에 다시 올라가야 해.', 'worry']] },
      presentChoice('SY'),
      { t: '그만 가 볼게', s: [] },
    ];
    if (has('c8')) return [['SY', '…폐회식 전까지만 기다려 줘. 부탁이야.', 'worry'], ['SY', '나도 알아. 이렇게 숨기는 게 옳지 않다는 거. 그래도… 조금만.', 'sad'], { c: qs }];
    if (!flag('syMet')) return [{ fn: () => { setF('syMet'); G.state.met.SY = true; } }, ...(isNew() ? [['SY', '왔구나. 아까 일 때문이지?', 'normal'], ['SY', '물어볼 게 있으면 물어봐. 폐회식 진행은 내가 맞춰 둘 테니까, 너희도 너무 무리하진 말고.', 'normal']] : [['SY', '별의 상징 일로 왔구나.', 'normal'], ['SY', '선생님이 부탁하셨다며. 폐회식 진행은 내가 맞춰 둘게. 너희도 너무 무리하진 마.', 'normal']]), { c: qs }];
    const k = KEYS.filter(has).length;
    return [k >= 3 ? ['SY', '…아직 확인할 게 남았구나. 폐회식 원고를 보던 중이라, 짧게 부탁할게.', 'normal'] : ['SY', '더 할 말 있니? 폐회식 준비로 바빠서.', 'normal'], { c: qs }];
  };
  T.NR = () => {
    if (!flag('introDone')) return [['NR', '왔어? 저 무대 기둥 별 봤지? 내가 직접 붙였어. 완전 잘 어울리지 않아?', 'smile'], ['NR', '체험 부스 별 모양 틀도 미술부가 만들어 줬다구. 수아한테 가 봐!', 'smile'], { fn: () => { G.state.met.NR = true; setF('nrMet'); } }];
    const qs = [
      { t: '남색 천에 대해 알아?', s: [say('NR_cloth'), ['NR', '무대 장식용 남색 벨벳 말이지? 아침 9시 반쯤 와 보니 누가 한 폭을 반듯하게 잘라 갔더라.', 'worry']] },
      { t: '개막식 때 어디 있었어?', s: [say('NR_alibi'), ['NR', '무대 위에서 현수막 끈 묶고 있었어. 바람에 자꾸 풀려서 20분 내내! 팔 빠지는 줄.', 'normal']] },
      { t: '서윤이에 대해', s: [say('NR_key'), ['NR', '서윤? 오늘 아침에 미술실 열쇠를 빌려 갔어. 난 여분 열쇠로 드나들었고.', 'normal'], ['NR', '책임감 하나는 진짜 최고야. 가끔 혼자 다 짊어지려는 게 문제지만.', 'worry']] },
      { t: '저 보관함은 뭐야?', if: () => flag('sawCab'), s: [say('NR_cab'), ['NR', '아, 그건 학생회에서 맡긴 물건이라 내 맘대로 못 열어. "폐회식 전까지만"이래.', 'worry']] },
      { t: '축제 준비는 어땠어?', s: [
        ['NR', '운동장 장식은 전부 미술부 작품이야! 현수막 글씨는 내가 밤새 썼다구~', 'smile'],
        ['NR', '서윤이랑은 1학년 때부터 단짝이야. 혼자 끙끙 앓는 타입이라, 내가 옆에서 시끄럽게 굴어 줘야 해.', 'smile'],
      ] },
      presentChoice('NR'),
      { t: '이만 갈게', s: [['NR', '언제든 놀러 와~', 'smile']] },
    ];
    return [flag('nrMet') ? ['NR', '또 왔네! 뭐 궁금한 거 있어?', 'smile'] : ['NR', '왔어? 들어와, 들어와. 물감 안 마른 데만 조심하고!', 'smile'], { fn: () => { setF('nrMet'); G.state.met.NR = true; } }, { c: qs }];
  };
  // ── 선생님 2명: 방향만 제시하고 범인·정답은 말하지 않는다.
  T.T1 = () => {
    G.state.met.T1 = true;
    if (flag('trophyBack')) return [['T1', '이안, 하린. 수고 많았다. 학생회가 학생회답게 일했구나.', 'smile'], ['T1', '서윤이한테는 내가 따로 이야기하마. 혼자 짊어지지 말라고.', 'normal']];
    if (!flag('introDone')) return [['T1', '오, 이안이랑 하린이구나. 부스 배치 덕분에 동선이 아주 깔끔하다. 행사기획부 수고했어.', 'smile'], ['T1', '하린이 포스터도 반응이 좋더라. 정문에서 다들 사진 찍던데.', 'smile'], ['B', '헤헤, 그쵸? 제가 별을 제일 크게 넣었거든요!', 'smile'], ['T1', '서윤이가 진행을 꼼꼼히 챙기고 있으니, 너희는 오늘 좀 즐기렴.', 'normal']];
    return [
      ready() ? ['T1', '정리가 거의 끝난 얼굴이구나. 서두르지 말고, 너희가 확인한 사실만으로 말하렴.', 'normal'] : ['T1', '확인은 잘 되고 있니? 운영 본부에선 일정 문의만으로도 정신이 없구나.', 'normal'],
      { c: [
        { t: '오늘 일정을 다시 알려 주세요', s: [['SYS', '09:40 축제 시작 · 10:00~10:20 개막식(운동장)\n12:00 동아리 공연 · 15:00 부스 운영 마감 · 17:00 폐회식'], ['T1', '개막식 때는 전교생이 운동장에 모였지. 본관은 거의 비어 있었을 거다.', 'normal']] },
        { t: '진열장 열쇠는 어떻게 관리돼요?', s: [['T1', '학생회 보관함 열쇠는 학생회 임원만 대여할 수 있게 해 뒀다. 빌리면 기록부에 적는 게 규칙이고.', 'normal'], ...(isNew() ? [['T1', '어제는 너희가 본 대로 내가 직접 잠그고, 곧장 보관함에 걸어 두었다.', 'normal']] : []), ['T1', '오늘 기록이 어떻게 남았는지는 너희가 직접 확인해 보렴.', 'normal']] },
        { t: '선생님은 누가 그랬다고 생각하세요?', s: [['T1', '확인되지 않은 사실로 누군가를 의심하지는 말자.', 'serious'], ['T1', '나도 모르는 건 모른다고 하마. 기록과 사람들의 말을 직접 맞춰 보는 게 너희 일이다.', 'normal'], ['B', '…네에. 쉽게 답 알려 주실 리가 없죠.', 'normal']] },
        { t: '다녀올게요', s: [] },
      ] },
    ];
  };
  T.T2 = () => {
    G.state.met.T2 = true;
    if (flag('trophyBack')) return [['T2', '받침대 퍼티 자국, 꽤 깔끔하게 메웠더라. 서윤이 손재주가 좋던데?', 'smile'], ['T2', '다음엔 미술실 쓸 때 나한테도 한마디 해 주렴.', 'smile']];
    if (!flag('introDone')) return [['T2', '어서 와. 무대 기둥 별 장식 봤니? 나리가 밤새 붙였단다.', 'smile'], ['T2', '수아네 체험 부스 별 틀도 미술부에서 잘라 줬어. 오늘 키링 재료가 모자랄 정도래.', 'smile'], ['NR', '선생님, 그건 제가 자랑하려고 했는데요~', 'smile']];
    return [
      ['T2', '준비한 물건이 많으니까, 어디에 무엇을 뒀는지 잘 확인해야 해.', 'normal'],
      { c: [
        { t: '축제 장식 재료는 어떻게 관리하세요?', s: [['T2', '천이나 퍼티 같은 재료는 미술실 선반에 두고, 미술부랑 축제 준비하는 학생들이 같이 써.', 'normal'], ['T2', '미술실 열쇠만 있으면 들어올 수 있지. 그래서 무엇을 언제 썼는지 적어 두라고 늘 말하는데…', 'worry']] },
        { t: '남색 벨벳은 어디에 쓰는 거예요?', s: [['T2', '무대 장식용으로 주문한 거야. 롤이 몇 개 남았는지는…', 'normal'], ['T2', '그 부분은 나도 확인해 볼게. 다만 실제 상황은 너희가 직접 살펴보는 게 좋겠구나.', 'normal']] },
        { t: '무대랑 부스는 누가 세웠어요?', s: [['T2', '무대 트러스랑 조명은 민준이네 방송부랑 같이 세웠어. 도윤이가 케이블을 많이 날라 줬고.', 'smile'], ['T2', '부스 장식은 나리랑 수아가 맞춰서 했지. 둘이 색깔 가지고 한참 싸우더니 결국 둘 다 넣었더라.', 'smile']] },
        { t: '전시실 장식은요?', s: [['T2', '진열장 리본은 오늘 아침에 미술부가 새로 바꾸기로 했었어. 진열장 열쇠는 학생회 소관이고.', 'normal']] },
        { t: '감사합니다', s: [] },
      ] },
    ];
  };
  T.bOpinion = () => {
    const L = [];
    // 하린은 직감으로 먼저 말하고, 이안은 확인된 사실로 되묻는다. 둘 중 누가 맞는지는 알려 주지 않는다.
    if (has('c5') && !said('NR_alibi')) L.push(['B', '솔직히… 남색 천이 미술실 거면 나리가 제일 수상하지 않아?', 'serious'], ['A', '재료가 미술실 거라는 것만으론 부족해. 그 시간에 나리가 어디 있었는지부터 확인하자.']);
    else if (said('NR_alibi') && said('DY_nr')) L.push(['B', '나리는 개막식 내내 무대 위였대. 도윤이도 봤다고 하고. 그럼 나리는 아닌 것 같아.', 'normal'], ['A', '그 시간엔 그랬겠지. 그래도 아침 9시 20분 기록은 따로 생각해 봐야 해.']);
    if (said('MJ_alibi') && !said('JH_onair')) L.push(['B', '민준이는 방송실에 혼자 있었대. 아무도 증명해 줄 수 없잖아! 수상해.', 'serious'], ['A', '혼자였다는 것만으로는 아무것도 증명되지 않아. 그 시간 복도에 누가 있었는지 알아보자.']);
    else if (said('JH_onair')) L.push(['B', '지호 말로는 방송실 문이 한 번도 안 열렸대. 민준이를 의심한 건 내가 너무 빨랐나…', 'worry'], ['A', '그래도 확인해 본 건 잘한 거야. 하나 지운 셈이니까.']);
    if (said('JH_noexhibit') && !said('JH_admit')) L.push(['B', '지호는 거짓말할 애가 아니야. 그냥 낯을 가려서 긴장한 거겠지.', 'normal'], ['A', '…그래도 목소리가 떨렸어. 기록이랑 한 번 맞춰 보고 싶어.']);
    if (said('JH_admit')) L.push(['B', '지호는 결국 9시 45분에 전시실에 들어갔다고 했어. 그때 별은 있었다고.', 'normal']);
    if (has('c2')) L.push(['B', '열쇠 대여 기록부엔 서윤이 이름이 있었어. 난 그게 제일 마음에 걸려.', 'worry'], ['A', '기록부는 아무나 적을 수 있는 곳에 펼쳐져 있었어. 다른 기록이랑 같이 봐야 해.']);
    if (has('r2') || said('SA_music')) L.push(['B', '개막식 중에 음악만 3분 나온 시간이 있었어. 그동안 무슨 일이 있었을까?', 'serious']);
    if (said('DY_sy') && said('SY_alibi')) L.push(['B', '서윤이는 "처음부터 끝까지 무대 옆"이라고 했는데, 도윤이는 인사 순서 때쯤 안 보였대.', 'serious'], ['A', '둘 중 하나는 잘못 기억하는 걸 수도 있어. 시간표에 같이 적어 두자.']);
    if (has('c6') || has('c7')) L.push(['B', '근데 별을 망가뜨리려던 거라면, 받침대를 고친다는 일지는 왜 있는 걸까?', 'worry']);
    if (!L.length) L.push(['B', '아직은 모르는 게 너무 많아. 일단 아무한테나 말 걸어 볼까? 그건 내 전문이잖아!', 'smile'], ['A', '좋아. 대신 들은 말은 그대로 적어 두자.']);
    return [{ fn: () => setF('bOpinion') }, ...L.slice(-6), ['B', '정리는 수첩 [시간표]랑 [진술]에서 해 보자. 결론은… 우리가 직접 내리는 거야.', 'smile']];
  };
  const addChoice = (steps, ch) => { const st = steps.find(x => x && x.c); if (st) st.c.splice(Math.max(0, st.c.length - 1), 0, ch); else steps.push({ c: [ch, { t: '다음에 이야기하자', s: [] }] }); return steps; };
  const done = id => flag(id);
  const sideFin = (id, title) => ({ fn: () => { setF(id); G.sideDone && G.sideDone(title); } });
  // 수아: 별 키링 만들기(v12 — 텍스트로 끝나던 구슬 정리를 실제 미니게임으로 바꿈, 완료 플래그는 예전 그대로 sq_sa)
  { const o = T.SA; T.SA = () => { const s = o(); s[0] = ['SA', '어서 와! 오늘은 별 모양 키링이 제일 인기 많아! 직접 장식을 조립해 볼래?', 'smile'];
    if (done('sq_sa')) s.splice(1, 0, ['SA', flag('keyringMade') ? '아까 만든 키링, 잘 달고 다니지? 또 만들고 싶으면 언제든 작업대로!' : '전에 도와준 거 아직 고마워! 이번엔 직접 키링도 만들어 봐.', 'smile']);
    return addChoice(s, { t: done('sq_sa') ? '키링 하나 더 만들어 볼래!' : '키링 만들어 볼래!', s: [
      ['SA', '좋아! 작업대 위 예시랑 똑같이 끈·구슬·별 장식을 놓으면 돼. 천천히 해도 괜찮아.', 'smile'],
      { fn: () => G.mini.start('keyring') } ] }); }; }
  T.keyringDone = (first) => [
    { fn: () => G.sfx('fanfare') },
    ['SA', '와, 예시랑 똑같아! 구슬 간격까지 완벽해.', 'surprise'],
    ['SA', '마지막으로 고리를 꽉 조이면… 완성! 이건 네 거야.', 'smile'],
    ['B', '우와, 별이 반짝반짝해! 나도 나중에 똑같이 만들래.', 'smile'],
    ['A', '작은 별인데도 손이 많이 가네. 그래도 직접 만드니까 더 소중한 느낌이야.'],
    ...(first ? [['SA', '별 하나에도 이렇게 마음이 들어가는 거야. 오늘 폐회식 별도… 분명 그렇겠지?', 'normal'], { fn: () => { setF('keyringMade'); } }, sideFin('sq_sa', '수아와 별 키링 만들기')] : [['SA', '또 하나 완성! 이번엔 누구 줄 거야?', 'smile']]),
  ];
  T.bk_table = () => [['A', '키링 작업대다. 끈과 구슬, 별 장식이 가지런히 놓여 있다.'], { c: [{ t: '키링 만들기', s: [{ fn: () => G.mini.start('keyring') }] }, { t: '그만두기', s: [] }] }];
  T.bk_beads = () => [['A', '색색의 유리구슬이 병마다 가득하다. 빛을 받으면 무지개처럼 반짝인다.'], ['B', '노란 구슬이 제일 빨리 줄어든대. 다들 별이랑 어울리는 색을 고르나 봐.', 'smile']];
  T.bk_display = () => [['A', '완성된 키링 샘플이 걸린 전시판이다.'], ...(flag('keyringMade') ? [['B', '우리 키링도 저기 걸린 것만큼 예쁘지?', 'smile']] : [['B', '저 금색 별 키링 진짜 예쁘다…', 'smile']])];
  T.bk_howto = () => [['SYS', '【별 키링 만들기】\n① 예시를 본다  ② 재료를 손가락으로 끌어 빈 칸에 놓는다(재료 → 칸 순서로 눌러도 됨)\n③ 예시와 같으면 완성!']];
  T.bk_cart = () => [['A', '재료 수레다. 끈 뭉치와 고리, 여분의 별 장식이 상자마다 정리돼 있다.']];
  // 분식 부스(v12): 담당 하늘(C1) · 손님(C4)
  T.C1 = () => [
    ['C1', flag('sq_food') ? '손님, 어서 오… 아, 너희구나! 주문 또 밀렸는데 한 번만 더 도와주라!' : '어서 오세요, 분식 부스입니다! …아, 이안이' + (G.bNear && !G.bNear() ? '' : '랑 하린이') + '네. 나 지금 진짜 정신없어…', flag('sq_food') ? 'smile' : 'worry'],
    { c: [
      { t: flag('sq_food') ? '주문 또 도와줄게' : '주문 도와줄까?', s: [['C1', '진짜? 살았다! 주문서 보고 재료를 접시에 올려 줘. 다 올리면 [전달하기]!', 'smile'], { fn: () => G.mini.start('food') }] },
      { t: '오늘 장사는 어때?', s: [['C1', '떡볶이가 제일 잘 나가. 우리 할머니 비법이거든. 저녁 되기 전에 떡이 다 떨어질 것 같아!', 'smile'], ...(flag('introDone') ? [['C1', '방송 들었어. 별 없어졌다며… 배고프면 생각도 안 되니까, 어묵 국물이라도 마시고 가.', 'worry']] : [])] },
      { t: '다음에 올게', s: [['C1', '언제든 와! …네, 손님! 떡볶이 둘이요!', 'smile']] },
    ] },
  ];
  T.C4 = () => flag('sq_food') ? [['C4', '아까 그 떡볶이, 진짜 맛있었어요! 축제 오길 잘했다.', 'smile']] : [['C4', '주문한 지 좀 됐는데… 배에서 소리 나요.', 'worry'], ['B', '우리가 도와주면 금방 나올 거예요!', 'smile']];
  T.foodDone = (first, n) => [
    { fn: () => G.sfx('serve') },
    ['C4', '와, 주문한 그대로예요! 잘 먹겠습니다!', 'smile'],
    ['C1', '살았다… 너희 손 진짜 빠르다!', 'smile'],
    ['B', '우리 둘이 분식집 차려도 되겠는데?', 'smile'],
    ['A', '사건 해결하면… 그때 진짜로 한 접시 사 먹자.'],
    ...(first ? [{ fn: () => { setF('foodJust'); } }, sideFin('sq_food', '분식 부스 주문 완성하기')] : [['C1', `벌써 ${n}접시째야. 이 정도면 일일 아르바이트상 줘야겠는데?`, 'smile']]),
  ];
  T.bf_counter = () => [['A', '주문대다. 철판 위에서 떡볶이가 보글보글 끓고 있다.'], { c: [{ t: '주문 돕기', s: [{ fn: () => G.mini.start('food') }] }, { t: '그만두기', s: [] }] }];
  T.bf_menu = () => [['SYS', '【오늘의 메뉴】 떡볶이 · 어묵꼬치 · 치즈 떡볶이 · 축제 특선(별 어묵)']];
  T.bf_shelf = () => [['A', '소스병과 떡, 어묵 상자가 빼곡하다. 파는 방금 썬 듯 향이 진하다.']];
  // 운동장 새 조사 지점
  T.ex_panel1 = () => [['SYS', '전시 안내: "역대 축제 기념품 — 해마다 학생들이 직접 만든 기념품을 모았습니다."']];
  T.ex_panel2 = () => [['SYS', '전시 안내: "학교 상장·메달 — 동아리와 학생회의 기록."'], ['B', '조명이 비추는 진열장마다 다 사연이 있네.', 'normal']];
  T.co_notice = () => [['A', '학생회 게시판. 축제 준비 일정표와 부스 배치도, 분실물 안내가 빼곡하다.'], ['SYS', '"부스 운영 15:00까지 · 폐회식 리허설 16:30 · 분실물은 학생회실로"']];
  T.co_docs = () => [['A', '문서 보관장이다. 서랍마다 "예산", "행사", "회의록" 이름표가 붙어 있다. 함부로 열 수는 없다.']];
  T.ar_rack = () => [['A', '미술부 작품 진열대. 축제 포스터 시안과 작은 수채화가 걸려 있다.'], ['B', '이 별 그림 포스터, 운동장에 붙어 있던 거다!', 'smile']];
  T.li_catalog = () => [['A', '도서관 자료 코너의 목록함이다. 작은 서랍마다 분야별 카드가 들어 있다.']];
  T.bc_mic = () => [['A', '마이크 옆 대본대에 오늘 방송 대본이 꽂혀 있다.'], ['SYS', '"…모두 운동장 무대 앞으로 모여 주세요. 곧 폐회식이 시작됩니다."']];
  T.bk_wait = () => [['A', '체험 대기석. 완성한 키링을 들고 사진을 찍는 손님들이 앉았다 간 자리다.']];
  T.pg_gate = () => [['A', '운동장 정문이다. "가을 축제" 현수막이 바람에 흔들린다.'], flag('introDone') ? ['B', '폐회식 전까지는 학교를 떠날 수 없어. 별을 찾아야지!', 'serious'] : ['B', '방금 들어왔는데 벌써 나가려고? 축제는 이제 시작이야!', 'smile']];
  T.pg_poster = () => [['SYS', '축제 포스터: "제27회 가을 축제 — 17:00 폐회식, 학교의 상징 \'별의 상징\' 공개!\n1998년 선배들이 함께 만든 별을 다시 만나요."'], ['B', '저 별 그림이 별의 상징이야. 실제로 보면 훨씬 예쁘대!', 'smile']];
  T.pg_info = () => [['A', '축제 운영 본부 천막. 무전기와 분실물 상자, 시간표가 놓여 있다.'], ['SYS', '지금 시각 ' + PHASES[phaseN()].t + ' · ' + PHASES[phaseN()].n + (FEST[phaseN()] ? '\n' + FEST[phaseN()] : '')]];
  T.pg_prep = () => [['A', '무대 뒤 준비 천막. 공연팀 의상과 소품 상자가 쌓여 있다.'], phaseN() >= 4 ? ['B', '폐회식 준비로 다들 분주하다.', 'normal'] : ['B', '리허설 순서표가 붙어 있네. 댄스부 다음이 밴드부래.', 'normal']];
  T.pg_seats13 = () => [['A', '무대 앞 관람석.'], phaseN() >= 5 ? ['B', '벌써 자리가 거의 찼어. 폐회식이 곧이야.', 'worry'] : phaseN() >= 2 ? ['B', '리허설 구경하는 사람들이 꽤 있네.', 'normal'] : ['B', '폐회식 때는 이 자리가 꽉 찰 거래!', 'smile']];
  T.pg_stageseat = () => [['A', '무대 앞 관람석이다. 폐회식 때는 이 자리가 꽉 찰 거라고 한다.']];
  T.pg_booth1 = () => [['A', '"별 모양 키링 만들기" 체험 부스다.']];
  T.pg_booth2 = () => [['A', '떡볶이 냄새가 난다…']];
  // 도윤: 무대 공연 같이 보기
  { const o = T.DY; T.DY = () => addChoice(o(), { t: '같이 공연 볼래?', if: () => !done('sq_dy') && G.map && G.map.id === 'playground', s: [
      ['DY', '좋지! 마침 댄스부 무대 시작한다. 저기 봐!', 'smile'],
      { fn: () => G.watchStage && G.watchStage() },
      ['DY', '봤어? 마지막 동작에서 다 같이 별 모양 만든 거!', 'surprise'],
      ['B', '우와… 폐회식에서도 저렇게 다 같이 모일 수 있으면 좋겠다.', 'smile'],
      ['DY', '그러니까 꼭 찾아 줘. 별 없는 폐회식은 상상하기 싫거든.', 'normal'],
      sideFin('sq_dy', '도윤과 무대 공연 보기') ] }); }
  // 나리: 그림 이야기
  { const o = T.NR; T.NR = () => addChoice(o(), { t: '그림 이야기 들려줄래?', if: () => flag('nrMet') && !done('sq_nr'), s: [
      ['NR', '오, 그림 얘기라면 언제든지! 저 이젤 위 그림 보여? 오늘 아침 운동장이야.', 'smile'],
      ['NR', '빛을 그릴 땐 밝은 색을 칠하는 게 아니라, 주변을 조금 어둡게 남겨 두는 거야. 그래야 빛이 떠올라.', 'normal'],
      ['A', '보이는 것만 그리는 게 아니라, 남겨 두는 자리도 그림이구나.'],
      ['NR', '바로 그거! 너 감 좋다. 축제 끝나면 미술부 전시에도 놀러 와.', 'smile'],
      sideFin('sq_nr', '나리의 그림 이야기 듣기') ] }); }
  // 민준: 방송 준비 구경(방송실 개방)
  { const o = T.MJ; T.MJ = () => addChoice(o(), { t: '방송 준비하는 거 구경해도 돼?', if: () => !flag('bcOpen'), s: [
      ['MJ', '구경? …뭐, 콘솔만 안 만지면 괜찮아. 방송실 문 열어 둘게.', 'normal'],
      ['MJ', '들어가면 화이트보드에 오늘 큐시트가 붙어 있을 거야. 내 자랑이지.', 'smile'],
      { fn: () => { setF('bcOpen'); } } ] }); }
  // 지호: 잠깐 쉬어 가기
  { const o = T.JH; T.JH = () => addChoice(o(), { t: '잠깐 쉬었다 할래?', if: () => !done('sq_jh'), s: [
      ['JH', '쉬, 쉬어도 될까요…? 아직 복도 끝까지 못 쓸었는데.', 'worry'],
      ['B', '잠깐이면 괜찮아. 오늘 처음 하는 축제지? 어때?', 'smile'],
      ['JH', '사실… 축제 준비 위원 하겠다고 손 든 거, 저 혼자뿐이었어요. 그래서 좀 무서웠는데.', 'normal'],
      ['JH', '선배들이 말 걸어 주니까 괜찮아졌어요. 내년엔… 저도 부스 하나 맡아 볼래요.', 'smile'],
      ['A', '응원할게. 그때는 우리가 손님으로 올게.'],
      sideFin('sq_jh', '지호와 잠깐 쉬어 가기') ] }); }
  // 복도 방송실 문
  T.h_broadcast = () => flag('bcOpen')
    ? [['A', '방송실. 민준이 열어 둔 문이다.'], { fn: () => G.goMap && G.later(0.05, () => G.goMap('broadcast', [12, 12.6, 0])) }]
    : [['A', '방송실. "ON AIR" 불이 켜져 있다. 마음대로 들어갈 수는 없다.']];
  // 방송실 안
  T.bc_console = () => [['A', '방송 콘솔이다. 버튼 옆마다 손글씨 메모가 빼곡하다.'], ['SYS', '"BGM 2번 — 폐회식 입장 (페이드 3초)" "교가 — 반주 시작 후 4초 뒤 마이크 ON"'], ['B', '초 단위까지 적어 놨어… 진짜 민준이답다.', 'smile'],
    ...(done('sq_mj') ? [] : [['A', '저렇게 꼼꼼하게 준비하니까 방송이 한 번도 안 끊기는 거구나.'], sideFin('sq_mj', '민준의 방송 준비 구경하기')])];
  T.bc_cue = () => [['A', '폐회식 큐시트다.'], ['SYS', '17:00 폐회식 시작 · 17:05 시상 · 17:15 "별의 상징" 공개 · 17:20 교가 제창'],
    ...(has('r2') ? [['A', '옆의 개막식 큐시트 원본. 10:05 줄만 파란 펜이다.']] : [['A', '그 옆에 개막식 큐시트 원본이 붙어 있다.'], ['SYS', '10:00 개막식 시작 — 집합 방송\n10:05 회장 인사 → 부회장 (← 이 줄만 파란 펜)\n10:06~10:09 음악(3분)\n10:20 개막식 끝'], { clue: 'r2' }, ['B', '이 줄만 펜 색이 달라. 음악이 3분 나간 시간도 있었네.', 'normal']])];
  T.bc_archive = () => [['A', '역대 축제 방송 자료가 연도별로 꽂혀 있다.'], ['B', '이렇게 오래된 테이프도 있구나. 옛날 축제 소리도 남아 있을까?', 'normal']];
  T.bc_gear = () => [['A', '무선 마이크와 무전기 보관함이다. 충전 표시등이 줄지어 깜박인다.']];
  // 새 조사 지점(분위기·인물 이야기, 단서 없음)
  T.pg_walkbench = () => [['A', '산책로 벤치다. 낙엽이 한 장 내려앉아 있다.'], ['B', '사건만 아니었으면 여기서 떡볶이 먹으면서 쉬었을 텐데.', 'smile']];
  T.pg_walksign = () => [['SYS', '"가을 산책로 — 축제 기간 동안 쓰레기는 되가져가 주세요"']];
  T.pg_resttable = () => [['A', '휴식 공간 테이블. 누가 두고 간 축제 팸플릿이 펼쳐져 있다.'], ['SYS', '팸플릿: "올해 축제 주제 — 함께 빛나는 별"']];
  T.pg_drinks = () => [['A', '음료 수레다. "차가운 보리차 무료!"라고 적혀 있다.'], ['B', '나중에 한 잔 마시자. 목이 칼칼해.', 'smile']];
  T.pg_photo = () => [['A', '축제 포토존이다. 가운데 별 장식이 비어 있다.'], ['B', '원래 여기 별의 상징 사진을 붙일 예정이었대. 폐회식 끝나면 다 같이 찍자!', 'smile']];
  T.pg_seats = () => [['A', '공연 관람석이다. 의자마다 응원 막대가 하나씩 놓여 있다.']];
  T.h_prep = () => [['A', '축제 준비실. 문이 잠겨 있다. 안에서 상자 옮기는 소리가 난다.']];
  T.h_vending = () => [['A', '자판기다. 축제 기간 한정 "별빛 사이다"가 품절이다.'], ['B', '아, 아깝다. 나 저거 마셔 보고 싶었는데.', 'worry']];
  T.ex_guestbook = () => [['A', '전시실 방명록이다.'], ['SYS', '"별의 상징, 매년 봐도 멋져요!" "졸업생입니다. 우리 때 생각나네요."'],
    ...(has('r0') ? [['A', '옆에 걸린 출입 기록부. 08:55 민준, 09:20 나리, 09:45 지호.']] : [['A', '방명록 옆에 오늘 아침 출입 기록부가 걸려 있다.'], ['SYS', '08:55 방송부 민준 — 스피커 점검\n09:20 미술부 나리 — 진열장 리본 교체 · "별 이상 없음"\n09:45 1학년 지호 — 청소'], { clue: 'r0' }, ['B', '아침에 이 방에 들어온 사람은 셋. 마지막으로 별을 본 기록은 9시 20분이네.', 'normal']])];
  T.co_minutes = () => [['A', '학생회 회의록이 연도별로 꽂혀 있다. 함부로 꺼내 볼 수는 없다.']];
  T.ar_easel2 = () => [['A', '아직 밑그림 단계인 그림이다. 무대와 사람들이 연필 선으로만 그려져 있다.']];
  T.li_paper = () => [['A', '학교 신문 이번 달 호다.'], ['SYS', '1면: "가을 축제, 올해도 함께 빛나요!"'], ['B', '신문부도 오늘 취재 다니겠네.', 'normal']];

  /* ---------------- v13 새 부스 내부: 고리 던지기 · 같은 모양 찾기 · 포토 부스 ---------------- */
  MAPS.booth_ring = {
    name: '고리 던지기 부스', w: 24, h: 14, theme: { floor: 'wood', woodPal: ['#b89060', '#ae8658', '#c29a68', '#a47e52'], wall: '#e8d2a0', wallDark: '#2f8048', wains: '#f6d24a', base: '#3f7a4c' }, particles: 'sparkle',
    build() { return room(24, 14); },
    props: () => [
      { p: 'flag', x: 1.2, y: 0.6, w: 1, h: 2.5, layer: 'wall' }, { p: 'flag', x: 21.8, y: 0.6, w: 1, h: 2.5, layer: 'wall' },
      { p: 'poster', x: 4.0, y: 1.0, w: 1.6, h: 1.6, o: { col: '#4bb36b', star: true }, layer: 'wall', inter: { id: 'br_rule', kind: 'look', name: '놀이 방법', rect: [3.6, 4.6, 2.4, 0.5] } },
      { p: 'prizeShelf', x: 16.6, y: 2.0, w: 4, h: 3.5, col: [16.6, 4.6, 4, 0.9], inter: { id: 'br_prize', kind: 'look', name: '경품 선반' } },
      { p: 'ringPegs', x: 8.6, y: 4.8, w: 6, h: 3.5, col: [8.6, 5.6, 6, 2.6], label: { t: '고리 던지기', x: 11.6, y: 4.45, size: 8, color: '#a8402a' }, inter: { id: 'br_pegs', kind: 'look', name: '기둥대(고리 던지기)', rect: [8.8, 10.2, 5.6, 0.6] } },
      { p: 'queue', x: 8.2, y: 9.4, w: 2, h: 1, col: [8.3, 10.1, 1.8, 0.2] }, { p: 'queue', x: 13.0, y: 9.4, w: 2, h: 1, col: [13.1, 10.1, 1.8, 0.2] },
      { p: 'ringBucket', x: 6.6, y: 9.6, w: 1.5, h: 1.5, col: [6.7, 10.4, 1.3, 0.6] },
      { p: 'bench', x: 17.4, y: 9.6, w: 3, h: 1.5, col: [17.5, 9.8, 2.8, 1.2] },
      { p: 'balloons', x: 1.6, y: 8.8, w: 1, h: 2.2 }, { p: 'balloons', x: 22.0, y: 8.6, w: 1, h: 2.2 },
      { p: 'plant', x: 2.6, y: 10.6, w: 1, h: 2, col: [2.7, 12.1, 0.8, 0.5] },
      { p: 'exitDoor', x: 10.5, y: 13, w: 3, h: 1, layer: 'wall', inter: { id: 'brg_exit', kind: 'door', name: '운동장으로 나가기', to: 'playground', spawn: [20.1, 16.9, 0] } },
    ],
    npcs: [{ id: 'C2', x: 16.2, y: 8.0, dir: 1, turns: [[1, 5], [0, 4], [3, 2.5]] }],
    routes: {},
    lights: { amb: '#fff4e6', list: [[11.6, 7, 100, '#fff0c0'], [18.6, 4.2, 60, '#ffe0a0']] },
  };
  MAPS.booth_match = {
    name: '같은 모양 찾기 부스', w: 22, h: 14, theme: { floor: 'wood', woodPal: ['#b8a0c8', '#ae96be', '#c2aad2', '#a48cb4'], wall: '#e8e0f4', wallDark: '#4a3270', wains: '#8a6ac8', base: '#4a3270' }, particles: 'sparkle',
    build() { return room(22, 14); },
    props: () => [
      { p: 'cardWall', x: 8.4, y: 0.9, w: 5, h: 2.25, layer: 'wall', inter: { id: 'bm_wall', kind: 'look', name: '카드 장식 벽', rect: [8.4, 4.6, 5, 0.5] } },
      { p: 'flag', x: 1.2, y: 0.6, w: 1, h: 2.5, layer: 'wall' }, { p: 'flag', x: 19.8, y: 0.6, w: 1, h: 2.5, layer: 'wall' },
      { p: 'cardTable', x: 8, y: 6.0, w: 6, h: 3, col: [8, 6.4, 6, 1.9], label: { t: '같은 모양 찾기', x: 11, y: 9.4, size: 8, color: '#4a3270' }, inter: { id: 'bm_table', kind: 'look', name: '카드 탁자', rect: [8.2, 8.4, 5.6, 0.5] } },
      { p: 'chair', x: 9.2, y: 9.1, w: 1, h: 1.3, col: [9.2, 9.6, 1, 0.5] }, { p: 'chair', x: 11.8, y: 9.1, w: 1, h: 1.3, col: [11.8, 9.6, 1, 0.5] },
      { p: 'sofa', x: 1.6, y: 6.6, w: 4, h: 2, col: [1.6, 6.9, 4, 1.6] },
      { p: 'bookshelf', x: 16.4, y: 2.0, w: 3, h: 3.5, col: [16.4, 4.5, 3, 1.0], inter: { id: 'bm_shelf', kind: 'look', name: '보드게임 선반' } },
      { p: 'plant', x: 19.6, y: 10.6, w: 1, h: 2, col: [19.7, 12.1, 0.8, 0.5] }, { p: 'balloons', x: 1.4, y: 10.2, w: 1, h: 2.2 },
      { p: 'exitDoor', x: 9.5, y: 13, w: 3, h: 1, layer: 'wall', inter: { id: 'bmt_exit', kind: 'door', name: '운동장으로 나가기', to: 'playground', spawn: [49, 16.9, 0] } },
    ],
    npcs: [{ id: 'C5', x: 15.4, y: 7.6, dir: 1, turns: [[1, 5], [0, 5]] }],
    routes: {},
    lights: { amb: '#f4eeff', list: [[11, 7.2, 100, '#f0e0ff'], [4, 5, 60, '#fff0c0']] },
  };
  MAPS.booth_photo = {
    name: '포토 부스', w: 22, h: 14, theme: { floor: 'wood', woodPal: ['#e8d8d0', '#dccac2', '#f0e2da', '#d4c0b6'], wall: '#fbf2f4', wallDark: '#c0587e', wains: '#f08bb0', base: '#c0587e' }, particles: 'sparkle',
    build() { return room(22, 14); },
    props: () => [
      { p: 'photoBackdrop', x: 3.0, y: 1.2, w: 6, h: 4, layer: 'wall' },
      { p: 'photoGallery', x: 13.6, y: 0.9, w: 5, h: 2.25, layer: 'wall', inter: { id: 'bp_gallery', kind: 'look', name: '사진 전시 벽(우리 사진)', rect: [13.6, 4.6, 5, 0.5] } },
      { p: 'softbox', x: 1.2, y: 5.0, w: 1.5, h: 3, col: [1.4, 7.6, 1.1, 0.4] }, { p: 'softbox', x: 9.4, y: 5.0, w: 1.5, h: 3, col: [9.6, 7.6, 1.1, 0.4] },
      { p: 'camera', x: 5.3, y: 7.8, w: 1.5, h: 3, col: [5.5, 10.4, 1.1, 0.4], label: { t: '촬영', x: 6.05, y: 11.25, size: 8, color: '#c0587e' }, inter: { id: 'bp_camera', kind: 'look', name: '사진 찍기', rect: [4.6, 10.8, 3, 0.6] } },
      { p: 'chair', x: 5.5, y: 5.4, w: 1, h: 1.3, col: [5.5, 5.9, 1, 0.5] },
      { p: 'table', x: 15.0, y: 7.4, w: 3, h: 2, o: { papers: 2 }, col: [15.0, 7.6, 3, 1.5], inter: { id: 'bp_props', kind: 'look', name: '포즈 소품 탁자' } },
      { p: 'plant', x: 19.8, y: 10.4, w: 1, h: 2, col: [19.9, 11.9, 0.8, 0.5] }, { p: 'balloons', x: 12.2, y: 4.4, w: 1, h: 2.2 },
      { p: 'exitDoor', x: 9.5, y: 13, w: 3, h: 1, layer: 'wall', inter: { id: 'bpt_exit', kind: 'door', name: '운동장으로 나가기', to: 'playground', spawn: [54.6, 56.6, 0] } },
    ],
    npcs: [{ id: 'C3', x: 13.6, y: 9.0, dir: 1, turns: [[1, 6], [0, 4]] }],
    routes: {},
    lights: { amb: '#fff4f6', list: [[6, 6, 110, '#fff6e0'], [2, 6.6, 60, '#ffffff'], [10.2, 6.6, 60, '#ffffff']] },
  };
  T.C2 = () => [
    ['C2', flag('sq_ring') ? '아, 명사수가 돌아왔습니다! 한 번 더 던져 보시겠어요?' : '자, 다음 도전자 입장입니다! 노란 띠가 붙은 기둥에 고리를 걸면 성공!', 'smile'],
    { c: [
      { t: '고리 던지기 할래!', s: [['C2', '고리를 뒤로 당겼다가 놓으면 날아갑니다. 많이 당길수록 멀리! 자, 긴장되는 순간!', 'smile'], { fn: () => G.mini.start('ring') }] },
      { t: '오늘 손님 많았어?', s: [phaseN() <= 2 ? ['C2', '개막식 끝나자마자 줄이 쫙! 도윤 선배는 벌써 세 번째 도전인데… 아직 무관입니다.', 'smile'] : phaseN() <= 3 ? ['C2', '오후 경기는 더 치열합니다! 다들 곰 인형을 노리고 있어요.', 'smile'] : ['C2', '오늘 경기는 여기까지! …저도 폐회식은 꼭 보고 싶거든요.', 'normal']] },
      { t: '다음에 올게', s: [] },
    ] },
  ];
  T.C5 = () => [
    ['C5', flag('sq_match') ? '문제! 다시 온 사람은 누구일까요? 정답, 눈썰미 대장!' : '문제! 이 중에 똑같은 카드는 몇 장일까요? 딱 한 장이에요!', 'smile'],
    { c: [
      { t: '해 볼래!', s: [['C5', '위에 보이는 그림이랑 똑같은 카드를 골라 주세요. 힌트는 없지만, 시간은 무제한이에요!', 'smile'], { fn: () => G.mini.start('match') }] },
      { t: '이 카드 누가 그렸어?', s: [['C5', '미술부 나리 선배가 밑그림을 그려 줬어요. 별 모양만 스무 가지!', 'smile']] },
      { t: '다음에 올게', s: [] },
    ] },
  ];
  T.C3 = () => [
    ['C3', flag('sq_photo') ? '또 왔네. 아까 사진, 벽에 걸어 뒀어. 빛이 참 좋더라.' : '어서 와. 지금 빛이 딱 좋아. 친구랑 배경, 포즈 골라서 한 장 찍고 가.', 'smile'],
    { c: [
      { t: '사진 찍을래!', s: [{ fn: () => G.mini.start('photo') }] },
      { t: '전시된 사진 볼래', s: [{ fn: () => G.mini.start('album') }] },
      { t: '다음에 올게', s: [] },
    ] },
  ];
  T.ringDone = (first) => [
    ['C2', '들어갔습니다! 노란 띠 기둥에 정확히!', 'surprise'],
    ['B', '우와, 이안아 손목 스냅 뭐야? 도윤이가 보면 분해하겠다!', 'smile'],
    ...(first ? [['C2', '첫 성공 기념! 경품 선반에서 별 쿠션 하나 가져가요.', 'smile'], ['A', '고마워. …생각보다 별 모양이 많은 축제네.'], sideFin('sq_ring', '고리 던지기 성공하기')] : [['C2', `벌써 ${(G.state.flags.ringWins || 2)}번째 성공이에요!`, 'smile']]),
  ];
  T.matchDone = (first) => [
    ['C5', '세 단계 전부 정답! 눈썰미 대장이네요.', 'smile'],
    ['B', '마지막 문제 진짜 헷갈렸어. 별 안쪽 무늬까지 보다니!', 'surprise'],
    ['A', '비슷해 보여도 하나씩 비교하면 달라. …뭐든 그렇겠지.'],
    ...(first ? [['C5', '나리 선배한테 자랑해야겠다. 선배가 그린 카드 다 맞힌 사람 처음이에요!', 'smile'], sideFin('sq_match', '같은 모양 찾기 끝까지 풀기')] : []),
  ];
  T.photoDone = (first, ph) => {
    const fr = (ph && ph.friends) || [];
    const L = [['C3', '응, 좋다. 웃는 순간은 두 번 안 오거든. 벽 맨 앞에 걸어 둘게.', 'smile']];
    if (fr.includes('B')) L.push({ fn: () => { G.callOff = true; } }, ['B', '나 눈 감은 거 아니지? …좋아, 이건 평생 간직이다!', 'smile'], { fn: () => { G.callOff = false; } });
    const who = fr.find(id => id !== 'B');
    const line = { SA: ['SA', '키링 들고 찍을걸! 다음엔 부스 앞에서 한 장 더!', 'smile'], DY: ['DY', '포즈 완벽했다. 나 무대 체질인가 봐.', 'smile'], NR: ['NR', '배경 색감 좋다~ 미술부 포스터에 써도 되겠어.', 'smile'], MJ: ['MJ', '촬영 시각 기록해 둘게. …농담 아니야.', 'normal'], JH: ['JH', '저, 저 사진 처음 찍어 봐요, 선배들이랑…!', 'smile'], SY: ['SY', '…고마워. 오늘 하루 중에 제일 편하게 웃은 것 같아.', 'smile'], C3: ['C3', '찍는 사람이 찍히는 건 오랜만이네. …나 어색하지?', 'smile'] }[who];
    if (line) L.push(line);
    if (first) L.push(sideFin('sq_photo', '포토 부스에서 기념사진 찍기'));
    return L;
  };
  for (const id of ['SA', 'C1', 'C2', 'C5', 'C3']) {
    const o = T[id];
    T[id] = () => {
      const steps = o(); if (!G.map || G.map.id !== 'playground') return steps;
      const play = x => (x.s || []).some(q => q && q.fn && /mini\.start/.test(String(q.fn)));
      steps.forEach(x => { if (x && x.c && x.c.some(play)) x.c = [{ t: '부스 안으로 들어갈래', s: [{ fn: () => G.enterBooth(id) }] }, ...x.c.filter(c => !play(c))]; });
      return steps;
    };
  }
  T.br_pegs = () => [['A', '초록 판 위에 나무 기둥 아홉 개가 서 있다.'], { c: [{ t: '고리 던지기', s: [{ fn: () => G.mini.start('ring') }] }, { t: '그만두기', s: [] }] }];
  T.br_rule = () => [['SYS', '【고리 던지기】 빨간 고리를 손가락으로 끌었다 놓으면 반대쪽으로 날아갑니다. 길게 끌수록 멀리!\n노란 띠 기둥에 걸면 성공! 몇 번이든 다시 던질 수 있어요.']];
  T.br_prize = () => [['A', '곰 인형, 별 쿠션, 색색 음료… 경품이 빼곡하다.'], ['B', '저 곰 인형, 도윤이가 노리던 거 아니야?', 'smile']];
  T.bm_table = () => [['A', '카드가 가지런히 엎어져 있다.'], { c: [{ t: '같은 모양 찾기', s: [{ fn: () => G.mini.start('match') }] }, { t: '그만두기', s: [] }] }];
  T.bm_wall = () => [['A', '별·하트·달·클로버 카드가 벽에 걸려 있다. 미술부가 그린 그림이라고 적혀 있다.']];
  T.bm_shelf = () => [['A', '보드게임 상자가 쌓여 있다. "축제 끝나고 빌려 가세요"라는 쪽지가 붙어 있다.']];
  T.bp_camera = () => [['A', '삼각대 위 카메라. 화면에 "준비 완료"가 깜박인다.'], { c: [{ t: '사진 찍기', s: [{ fn: () => G.mini.start('photo') }] }, { t: '그만두기', s: [] }] }];
  T.bp_gallery = () => [{ fn: () => G.mini.start('album') }];
  T.bp_props = () => [['A', '왕관 머리띠, 별 막대, 커다란 안경… 포즈 소품이 가득하다.']];
  /* =================================================================================
     새 도입부 — 축제 전날(별의 트로피 보관) → 다음 날 오전 소집 방송 → 학생회실 → 조사 시작
     flags.eve : 새 게임에만 있는 진행 값. 0 시작 전 · 1 하린 찾기 · 2 학생회실로 · 3 별 챙기기 · 4 별 옮기는 중 · 5 진열장에 넣음 · 6 잠금 확인(하교) · 9 전날 끝
     flags.morn: 1 소집 방송을 들음(학생회실로 이동) · 2 사건 설명까지 끝남
     예전 저장에는 eve 가 없으므로 isNew()=false → 예전 안내판 사건 시작(T.board_incident)이 그대로 쓰인다.
     introDone(조사 시작) · prologueDone(하린과 만남)의 뜻은 바꾸지 않는다. split: 따로 조사하기로 함. 연출 함수는 main.js G.eve.*
     이 구간에서는 단서·진술을 얻지 않고, 범인·동기·밑면 문구·받침대 흔들림을 말하거나 암시하지 않는다. */
  const isNew = () => !!(G.state && G.state.flags && 'eve' in G.state.flags);
  const eveN = () => (isNew() ? G.state.flags.eve | 0 : -1);
  const pre = () => isNew() && !flag('introDone');
  const heard = () => !!G.state.flags.morn; // 소집 방송을 들었는가
  const setEve = n => { G.state.flags.eve = n; };
  const PA = t => ['SYS', t, 'pa'];   // 교내 방송(이름칸에 '교내 방송'으로 표시)

  // 이 구간에서만 쓰는 인물 배치·조명(맵 자체는 기존 복도·학생회실·전시실·운동장 그대로)
  function scene(map) {
    if (!pre()) return null;
    const e = eveN();
    if (e < 9) return {
      hallway: { npcs: [{ id: 'MJ', x: 11.6, y: 7.0, dir: 2 }, { id: 'DY', x: 14.0, y: 7.4, dir: 1 }, { id: 'JH', x: 22.6, y: 10.4, dir: 1 }, { id: 'SA', x: 26.6, y: 8.0, dir: 2 }],
        routes: { JH: [[22.6, 10.4, 5, 1], [19.0, 11.6, 3, 1], [26.4, 11.4, 3, 2]] }, lights: { amb: '#ffe2bc', list: [[2.8, 3, 90, '#ffd090'], [24.7, 3, 90, '#ffd090'], [39.4, 3, 90, '#ffd090'], [21, 13.5, 80, '#ffdca0']] } },
      council: { npcs: [{ id: 'SY', x: 14.4, y: 15.6, dir: 1 }, { id: 'NR', x: 12.4, y: 15.7, dir: 2 }, ...(e < 3 ? [{ id: 'T1', x: 19.8, y: 15.6, dir: 0 }] : [])], routes: {}, lights: { amb: '#ffe0b8', list: [[7.9, 3.5, 100, '#ffd8a0'], [11.4, 3.5, 100, '#ffd8a0'], [26.6, 10.2, 50, '#ffe8a0']] } },
      exhibit: { npcs: [...(e === 4 ? [{ id: 'T1', x: 15.0, y: 14.2, dir: 2 }] : []), { id: 'T2', x: 25.6, y: 9.6, dir: 3 }], routes: {} },
      playground: { npcs: [], routes: {} },
    }[map] || { npcs: [], routes: {} };
    return {
      hallway: { npcs: [{ id: 'VS', x: 19.4, y: 6.6, dir: 3 }, { id: 'VS2', x: 21.9, y: 6.6, dir: 3 }], routes: {} },
      council: { npcs: [{ id: 'T1', x: 17.2, y: 9.7, dir: 0 }, { id: 'SY', x: 14.9, y: 9.7, dir: 2 }, { id: 'NR', x: 11.0, y: 12.6, dir: 2 }, { id: 'DY', x: 23.0, y: 13.4, dir: 1 }, { id: 'JH', x: 12.6, y: 15.7, dir: 3 }], routes: {} },
    }[map] || { npcs: [], routes: {} };
  }
  function bgm() { return !pre() ? null : eveN() < 9 ? 'booth' : G.state.flags.morn === 1 ? 'mystery' : 'festival'; }
  function clock() { return pre() ? (eveN() < 9 ? { t: '16:50', n: '축제 전날' } : { t: '10:50', n: '축제 당일 오전' }) : PHASES[phaseN()]; }
  function goalText() {
    if (flag('introDone')) return GOAL;
    if (!isNew()) return '오늘은 가을 축제 날. 축제를 둘러보고 안내판에서 일정을 확인하자.';
    return eveN() < 9 ? '내일은 가을 축제. 하교하기 전에 별의 트로피를 전시실에 잘 보관해 두자.' : !heard() ? '가을 축제 당일. 개막식이 끝나고 본격적인 축제가 시작됐다.' : '이정민 선생님이 학생회를 급히 불렀다. 무슨 일인지 학생회실에서 들어 보자.';
  }
  // 1단계(사건 전)는 새 게임과 예전 저장이 서로 다른 목표를 가진다
  const oldS0 = STAGES[0];
  STAGES[0] = {
    get title() { return !isNew() ? oldS0.title : eveN() < 9 || flag('introDone') ? '축제 전날' : heard() ? '긴급 소집' : '축제 당일'; },
    get short() { return !isNew() ? oldS0.short : ''; },
    get goal() {
      if (!isNew()) return oldS0.goal;
      return { 0: '내일 축제를 위해 남은 일을 마무리하자', 1: '복도에서 포스터를 붙이고 있는 하린을 찾아가자', 2: '하린과 함께 학생회실에 들르자', 3: '탁자 위 별의 트로피를 챙기자', 4: '별의 트로피를 전시실 진열장까지 조심히 옮기자', 5: '진열장이 잘 잠겼는지 확인하자', 6: '복도 아래쪽 문으로 나가 하교하자' }[eveN()] || (heard() ? '긴급 소집 방송이 나왔다. 학생회실로 가자' : '개막식이 끝났다. 하린과 함께 축제를 둘러보자');
    },
    get why() { return !isNew() ? oldS0.why : eveN() < 9 ? '내일 폐회식에서 공개할 학교의 상징이다. 오늘 안에 제자리에 두어야 한다.' : heard() ? '이정민 선생님이 학생회와 각 부 대표를 급히 불렀다.' : '맡은 일을 마쳤으니, 이제 축제를 즐길 차례다.'; },
    tasks: () => !isNew() ? oldS0.tasks() : eveN() < 9 && !flag('introDone')
      ? [['하린과 만나기', eveN() >= 2], ['학생회실에서 별의 트로피 받기', eveN() >= 4], ['전시실 진열장에 별 보관하기', eveN() >= 5], ['잠금 확인하고 하교하기', eveN() >= 9]]
      : [['별의 트로피를 전시실에 보관하기(전날)', eveN() >= 9], ...(heard() || flag('introDone') ? [['학생회실로 가서 이야기 듣기', flag('introDone')]] : [['하린과 축제 둘러보기', false]])],
  };

  /* ---- 전날 장면 대본 ---- */
  const EVE = {
    start: () => [
      ['A', '전시실 앞 통로 폭, 1.8미터. …됐다. 이걸로 동선표는 끝.'],
      ['A', '포스터 붙이러 간 하린이만 찾으면 되겠네. 복도 오른쪽으로 갔을 텐데.'],
      { fn: () => { setEve(1); G.objectiveToast(); G.guide(); } }, // 조작 안내는 실제 버튼 옆에 한 단계씩(main.js GUIDE)
    ],
    meetB: () => [
      ['B', '이안아, 잠깐만! 거기 서서 이것 좀 봐 줘. 이 포스터 수평 맞아?', 'normal'],
      { c: [
        { t: '왼쪽이 조금 낮아', s: [['B', '어디, 이만큼? …오, 맞았다! 역시 인간 수평계!', 'smile'], ['A', '…그거 칭찬이지?']] },
        { t: '응, 괜찮아', s: [['B', '네가 "괜찮아"라고 하면 진짜 괜찮은 거지. 좋아, 마지막 한 장 끝!', 'smile'], ['A', '왼쪽이 아주 조금 낮긴 한데… 아니야, 괜찮아.']] },
      ] },
      ['B', '이걸로 포스터 서른두 장 완료! 테이프만 다섯 롤 썼어. 손가락이 아직도 끈적끈적해.', 'smile'],
      ['A', '난 부스 배치도를 세 번째 고쳤어. 분식 부스 줄이 트랙으로 넘어올 것 같아서.'],
      ['B', '또? 넌 걱정을 미리 다 해 두는 타입이라니까. 덕분에 내일 내가 편하겠지만!', 'smile'],
      ['B', '참, 이정민 선생님이 가기 전에 학생회실 들르래. 우리 둘한테 맡길 게 있으시대.', 'normal'],
      ['A', '지금? …기다리시겠다. 가자.'],
      { fn: () => { setEve(2); G.eve.joinB(); G.objectiveToast(); } },
    ],
    council: () => [
      { fn: () => G.eve.councilIn() },
      ['NR', '아니, 리본은 무조건 보라색이라니까? 금색 별에 금색 리본이면 하나도 안 보여!', 'serious'],
      ['SY', '진열장 안쪽 천도 보라색이잖아. …그래도 네가 그렇게까지 말하면 이유가 있겠지.', 'normal'],
      ['NR', '있지! 내일 아침에 내가 직접 새로 달 거야. 보면 서윤이 너도 인정할걸?', 'smile'],
      ['SY', '알았어. 대신 아홉 시 반 전에는 끝내 줘. 바로 개막식 준비니까.', 'smile'],
      ['T1', '왔구나. 둘 다 마지막까지 고생이 많다.', 'smile'],
      ['B', '선생님, 포스터 다 붙였어요! 제가 별을 제일 크게 넣은 거 보셨죠?', 'smile'],
      ['T1', '봤다마다. 정문에서부터 별만 보이더라.', 'smile'],
      { fn: () => G.eve.lookStar() },
      ['T1', '부탁할 건 저 탁자 위의 별이다. 리허설에 쓰고 돌아왔는데, 오늘 안에 전시실 진열장에 다시 넣어 두어야 해.', 'normal'],
      ['A', '별의 트로피를요? …저희가 옮겨도 돼요?'],
      ['T1', '전시 공간 배치를 맡은 게 이안이잖니. 어디에 어떻게 놓이는지는 네가 제일 잘 알지.', 'normal'],
      ['SY', '부탁할게, 이안아. 난 내일 인사말 원고를 마저 봐야 해서.', 'normal'],
      ['NR', '쟤 저거 어제도 고치고 그제도 고쳤어. 이제 그만 고쳐도 된다니까?', 'smile'],
      ['SY', '…한 문장만 더.', 'smile'],
      ['T1', '난 먼저 가서 진열장을 열어 두마. 서두르지 말고 천천히 오렴.', 'normal'],
      { fn: () => G.eve.t1Out() },
      { fn: () => { setEve(3); G.eve.reload(); G.objectiveToast(); } },
    ],
    star: () => [
      ['A', '별의 트로피다. 금빛 별 아래에 오래된 원목 받침대가 붙어 있다.'],
      ['B', '와, 이렇게 가까이서 보는 건 처음이야! 사진보다 훨씬 예쁘다…', 'surprise'],
      { c: [
        { t: '두 손으로 든다', s: EVE.pick() },
        { t: '조금 더 살펴본다', s: [['A', '받침대 앞에 작은 명판이 있어. "1998". 모서리는 닳아서 반들반들하고.'], ['A', '별에도 손자국이 여러 겹이야. 많은 사람이 만졌던 물건이구나.'], ['B', '우리가 태어나기도 전 사람들 손자국이라니. 기분이 이상해.', 'normal'], ...EVE.pick()] },
      ] },
    ],
    pick: () => [
      { fn: () => { setEve(4); G.eve.pickUp(); } },
      ['A', '…생각보다 무겁네. 두 손으로 들어야겠다.'],
      ['B', '문은 내가 다 열게! 넌 앞만 보고 걸어.', 'smile'],
      { fn: () => G.objectiveToast() },
    ],
    place: () => [
      ['A', '진열장 바닥에 네모난 자국이 있어. 늘 이 자리였구나. …여기에 맞춰서.'],
      { fn: () => G.eve.place() },
      ['B', '딱 맞았다! 인간 수평계 2연승!', 'smile'],
      ['T1', '잘 놓았구나. 1998년에 학생들이 다 같이 만든 뒤로, 축제 마지막에 이 별을 함께 보는 게 우리 학교 전통이었단다.', 'normal'],
      ['A', '그래서 폐회식에서 공개하는 거군요.'],
      ['T1', '그래. 요즘은 그저 오래된 트로피로만 아는 아이들이 더 많지만 말이다. 내일은 오랜만에 제대로 보여 주고 싶구나.', 'normal'],
      ['B', '포스터에 별 크게 넣길 잘했네요. 내일 다들 보러 올 거예요!', 'smile'],
      { fn: () => G.eve.lock() },
      ['T1', '진열장 열쇠는 학생이 빌리면 기록부에 적는 게 규칙이지만, 오늘은 내가 직접 열고 잠갔으니 됐다. 이 길로 학생회실 보관함에 걸어 두고 가마.', 'normal'],
      ['T1', '잘 잠겼는지 한 번만 더 봐 주겠니? 이안이가 확인하면 나도 안심이 되거든.', 'smile'],
      { fn: () => G.eve.t1Out() },
      { fn: () => { setEve(5); G.objectiveToast(); } },
    ],
    check: () => [
      { fn: () => G.sfx('lock') },
      ['A', '자물쇠를 당겨 봤다. …단단히 잠겨 있다.'],
      ['A', '별도 받침대도 제자리. 유리도 깨끗하고.'],
      ['B', '확인 끝? 너 세 번 할 거지?', 'smile'],
      ['A', '…두 번만.'],
      { fn: () => G.sfx('lock') },
      ['B', '좋아, 그럼 이제 집에 가자! 내일은 하루 종일 놀 거니까!', 'smile'],
      { fn: () => { setEve(6); G.objectiveToast(); } },
    ],
    home: () => [
      { fn: () => G.eve.yard() },
      ['B', '와… 불 켜지니까 벌써 축제 같아.', 'smile'],
      ['A', '내일 이맘때면 폐회식이네.'],
      ['B', '있잖아, 나 내일 떡볶이 먹고, 고리 던지고, 사진도 찍을 거야. 넌 뭐 할 거야?', 'smile'],
      ['A', '동선 확인.'],
      ['B', '그런 거 말고!', 'surprise'],
      ['A', '…별 키링 만들기. 그건 좀 궁금해.'],
      { fn: () => G.eve.yardStage() },
      ['B', '저 무대 한가운데에 우리가 넣어 둔 별이 놓이는 거지?', 'normal'],
      ['A', '응. 내일 저 자리에서 다시 보는 거야.'],
      ['B', '맨 앞자리 맡아 놓을게. 늦으면 안 돼!', 'smile'],
      { keep: true, fn: () => G.eve.night() },
    ],
    morning: () => [
      ['B', '개막식은 하나도 못 봤네. 정문에서 안내문만 삼백 장은 나눠 준 것 같아.', 'worry'],
      ['A', '나도. 입구 쪽 줄 정리하느라 무대는 한 번도 못 봤어.'],
      ['B', '그래도 포스터 보고 왔다는 손님이 열두 명! 내가 다 셌어. 이제 진짜 놀아도 되지? 떡볶이부터!', 'smile'],
      { fn: () => G.eve.broadcast() },
      PA('"학생회 소속 학생들에게 안내드립니다. 현재 학생회 담당 선생님의 요청으로 긴급 소집이 있습니다."'),
      PA('"학생회 소속 학생들은 지금 즉시 학생회실로 모여 주시기 바랍니다. 축제 준비를 맡은 각 부 대표도 함께 와 주시기 바랍니다."'),
      { emote: ['B', '!'] },
      ['B', '긴급 소집? 축제 한가운데에?', 'surprise'],
      ['A', '민준이 목소리가 평소보다 빨랐어. …그냥 회의는 아닌 것 같아.'],
      ['B', '떡볶이는 나중에! 학생회실로 가자.', 'serious'],
      { fn: () => { G.state.flags.morn = 1; G.eve.toCouncil(); } },
    ],
    meeting: () => [
      { fn: () => G.eve.meetIn() },
      ['DY', '긴급 소집은 처음인데. 뭐야, 무슨 일이야?', 'normal'],
      ['NR', '나도 몰라. 풀 바르다 말고 뛰어왔단 말이야.', 'normal'],
      ['SY', '선생님, 올 사람은 거의 다 온 것 같아요.', 'normal'],
      ['T1', '바쁜데 불러서 미안하다. 길게 말하지 않으마.', 'serious'],
      ['T1', '폐회식 준비로 10시 45분쯤 전시실에 들렀는데… 진열장이 비어 있었다. 별의 트로피가 없어졌어.', 'worry'],
      { fn: () => G.eve.shock() },
      ['B', '네?! 없어졌다고요?', 'surprise'],
      ['NR', '잠깐, 잠깐만요. 거기 리본, 제가 아침에 새로 달았는데요? 그런데 별이 없다고요?', 'surprise'],
      ['DY', '누가 들고 간 거예요? 그럼 찾아야죠! 운동장은 제가 한 바퀴 돌게요!', 'serious'],
      { fn: () => G.eve.mjIn() },
      ['MJ', '마이크 끄자마자 왔습니다. 10시 45분… 적어 뒀어요. 진열장 상태는 어땠습니까?', 'serious'],
      ['T1', '손대지 않고 바로 나왔다. 자세한 건 직접 봐야 알 거다.', 'normal'],
      ['JH', '저…', 'worry'],
      ['B', '지호야, 왜?', 'normal'],
      ['JH', '아, 아니에요. …죄송해요.', 'worry'],
      ['A', '…어제 제가 넣었어요. 하린이랑 둘이 옮겼고, 자물쇠도 당겨 봤어요. 분명히 잠겨 있었는데.'],
      ['B', '맞아요, 저도 옆에서 봤어요. 이안이는 두 번이나 확인했다고요!', 'serious'],
      ['T1', '안다. 잠근 건 나였으니까. 너희를 탓하려고 부른 게 아니다.', 'normal'],
      ['NR', '야, 이안. 아무도 너 의심 안 해. 그 표정 좀 풀어.', 'normal'],
      ['SY', '폐회식은 17시예요. 그때까지 부스랑 공연은 예정대로 진행할게요. 손님들이 불안해하지 않도록요.', 'serious'],
      ['T1', '그래, 진행은 서윤이가 맡아 다오. 그리고 이안, 하린.', 'normal'],
      ['T1', '어제 별을 마지막으로 넣은 것도, 축제 배치와 안내를 제일 잘 아는 것도 너희다. 어제 그 뒤부터 조금 전까지 무슨 일이 있었는지 확인해 줄 수 있겠니?', 'normal'],
      { c: [
        { t: '제가 넣은 별이에요. 끝까지 확인할게요.', s: [['T1', '고맙다. 다만 책임감과 자책은 다른 거다. 그것만 기억하렴.', 'normal']] },
        { t: '먼저 전시실부터 보고 싶어요.', s: [['T1', '좋은 순서구나. 본 것부터 시작하면 된다.', 'normal']] },
      ] },
      ['B', '저도요! 사람들한테 말 거는 건 제가 맡을게요.', 'smile'],
      ['T1', '확인되지 않은 사실로 누군가를 의심하지는 말자. 축제는 오늘 하루지만, 너희는 내일도 같이 지낼 사이니까.', 'serious'],
      ['T1', '민준이는 별을 본 사람을 찾는 방송을 부탁한다. 짧고 차분하게.', 'normal'],
      ['MJ', '15초면 됩니다.', 'normal'],
      { fn: () => G.eve.meetOut() },
      PA('"안내드립니다. 전시실에 있던 \'별의 상징\'을 보신 분은 학생회나 축제 운영 본부로 알려 주시기 바랍니다."'),
      ['B', '저기, 이안아. 아까 지호 말이야. 뭔가 말하려다 말았지?', 'normal'],
      ['A', '…그랬어? 난 진열장 생각만 하고 있었어.'],
      ['B', '넌 물건을 보고, 난 사람을 보고. 그럼 딱 맞네!', 'smile'],
      ['B', '그럼 따로 돌아 보자! 영상 통화는 켜 둘게. 네가 보는 건 나한테도 보여 줘.', 'smile'],
      ['A', '좋아. 난 본관 1층 전시실. 어제 우리가 별을 놓은 자리부터 볼게.'],
      ['B', '난 어제 별 들고 지나온 복도! 뭐 있으면 바로 말할게.', 'smile'],
      { fn: () => setF('split') },
      { fn: () => G.objectiveToast() },
    ],
  };
  // 전날·소집 때 말을 걸었을 때(별을 들고 있을 때는 반응이 다름)
  const carrying = () => pre() && eveN() === 4;
  const met = (id, L) => [{ fn: () => { G.state.met[id] = true; } }, ...L];
  const EVE_T = {
    B: () => eveN() === 1 ? EVE.meetB() : eveN() >= 9 ? [['B', '학생회실로 가자! 방송 들었잖아.', 'serious']]
      : carrying() ? [['B', '왼쪽 비었어, 오른쪽에 화분! …나 지금 내비게이션 같지 않아?', 'smile'], ['A', '덕분에 앞만 보고 있어.']]
      : eveN() === 6 ? [['B', '내일 뭐 입고 올까? 아, 교복이지 참.', 'smile'], ['A', '나가는 문은 복도 아래쪽이야.']]
      : eveN() === 5 ? [['B', '선생님이 한 번 더 확인하랬지? 네 전문이잖아.', 'smile']]
      : [['B', '선생님이 맡기실 거라면… 혹시 내일 간식 심부름? 그건 자신 있는데!', 'smile'], ['A', '일단 들어 보고 정하자.']],
    MJ: () => met('MJ', carrying() ? [['MJ', '그거 들고 있을 땐 말 안 걸게. 떨어뜨리면 방송 사고보다 커.', 'serious']]
      : [['MJ', '케이블 길이 재는 중이야. 방송실에서 무대까지 정확히 86미터.', 'normal'], ['DY', '내가 86미터를 네 번 왕복했다는 뜻이지!', 'smile'], ['MJ', '세 번 반. 마지막 절반은 내가 들었어.', 'normal'], ['B', '둘이 은근히 잘 맞는다니까.', 'smile']]),
    DY: () => met('DY', carrying() ? [['DY', '내가 문 잡아 줄까? 나 안 뛰어! 진짜로 걸어갈게!', 'smile'], ['B', '문은 내 담당이거든?', 'smile']]
      : [['DY', '야, 이안! 내일 트랙 쪽 부스 줄, 내가 봐 줄게. 사람 몰리면 몸으로 막는 건 자신 있어.', 'smile'], ['A', '몸으로 막지 말고 줄 서는 방향만 알려 줘.'], ['DY', '오케이! …그게 더 어려운데?', 'surprise']]),
    JH: () => met('JH', carrying() ? [['JH', '…진짜 반짝거려요. 사진으로만 봤는데.', 'surprise'], ['A', '내일 폐회식에서 더 가까이 볼 수 있을 거야.'], ['JH', '네… 내일요.', 'smile']]
      : [['JH', '아, 안녕하세요. 1학년 최지호예요. 축제 준비 위원이고… 내일도 본관 청소 맡았어요.', 'worry'], ['B', '이 긴 복도를 혼자 다 쓸었어? 대단하다! 내일은 부스도 꼭 구경해.', 'smile'], ['JH', '네, 네… 저는 별이 제일 보고 싶어요.', 'normal']]),
    SA: () => met('SA', carrying() ? [['SA', '어머, 진짜 별이다! …우리 키링이랑 뾰족한 각도까지 똑같네. 나리가 제대로 그렸구나.', 'surprise'], ['SA', '얼른 가. 붙잡고 있으면 팔 아프겠다.', 'smile']]
      : [['SA', '이안아, 하린아, 오늘도 고생 많았어. 난 키링 재료만 옮기면 끝이야.', 'smile'], ['SA', '나리가 별 틀을 스무 개나 잘라 줬어. 색 고르다가 한참 실랑이했지만.', 'smile'], ['B', '누가 이겼어?', 'smile'], ['SA', '둘 다 넣기로 했어. 그럼 안 싸워도 되잖아?', 'smile']]),
    SY: () => met('SY', [['SY', '배치도 마지막 수정본까지 다 봤어. 고마워, 이안아. 덕분에 난 원고에만 집중할 수 있었어.', 'smile'], ['A', '사실 한 군데 더 고칠까 고민 중이야.'], ['SY', '…그 마음 알아. 근데 지금 것도 충분히 좋아.', 'smile'], ['NR', '그 말 그대로 너한테 돌려준다, 서윤아.', 'smile']]),
    NR: () => met('NR', [['NR', '서윤이랑 난 1학년 때 짝이었거든. 그때도 쟤는 필기를 두 번씩 했어.', 'smile'], ['NR', '옆에서 안 말리면 밤새 원고만 고칠걸? 오늘은 내가 끌고 하교할 거야.', 'smile'], ['SY', '다 들려, 나리야.', 'smile']]),
    T1: () => met('T1', [['T1', '천천히 하렴. 별은 도망가지 않으니까.', 'smile']]),
    T2: () => met('T2', [['T2', '어서 오렴. 조명 각도 하나만 더 맞추면 오늘 일은 끝이란다.', 'smile'], ['T2', '저 별 말이야, 1998년 학생들이 나무를 깎고 금속을 두드려서 직접 만들었대. 손 많이 간 물건은 보면 알지.', 'normal'], ...(carrying() ? [['T2', '가운데 진열장이야. 유리에 부딪히지 않게 조심하고.', 'normal']] : [])]),
    VS: () => [['VS', '혹시 전시실은 어느 쪽이에요? 별의 상징을 미리 보고 싶어서요.', 'smile'], ['B', '저쪽 끝인데요, 폐회식 때 무대에서 더 크게 보실 수 있어요!', 'smile']],
    VS2: () => [['VS2', '개막식 막 끝났죠? 화장실 찾다가 길을 잃었네요.', 'normal'], ['A', '복도 끝에서 왼쪽이에요.']],
  };
  // 전날·소집 때 조사했을 때(이 구간에서는 단서를 주지 않는다)
  const EVE_LOOK = {
    eve_star: () => EVE.star(),
    ex_case: () => eveN() === 4 ? EVE.place() : eveN() === 5 ? EVE.check() : [['A', '별은 잘 들어가 있어. 이제 하교하자.']],
    h_broadcast: () => [['A', '방송실이다. 바닥에 케이블이 잔뜩 깔려 있어서 지금은 들어가기 어렵겠어.']],
    h_schedule: () => [['A', '내일 일정표다.'], ['SYS', '10:00 개막식 (운동장, 전교생 집합)\n12:00 동아리 공연\n15:00 부스 운영 마감\n17:00 폐회식 — 별의 상징 공개'], ['B', '내일 이대로만 되면 완벽해!', 'smile'], ['A', '그 "이대로만"이 제일 어려운 거야.']],
    co_log: () => [['A', '열쇠 대여 기록부다. 학생이 열쇠를 빌릴 때 이름과 시간을 적는다.'], ['A', '리허설 때 진열장은 선생님이 직접 여셨으니, 오늘 칸은 비어 있네.']],
    co_board: () => [['A', '화이트보드에 내일 순서가 적혀 있다.'], ['SYS', '10:00 개막식 · 12:00 동아리 공연 · 15:00 부스 마감 · 17:00 폐회식\n(동그라미) 별의 트로피 → 전시실로']],
    co_keybox: () => [['A', eveN() === 6 ? '열쇠 보관함이다. 진열장 열쇠도 제자리에 돌아와 있다.' : '열쇠 보관함이다. 진열장 열쇠 자리만 비어 있다. 선생님이 가지고 가셨겠지.']],
    co_table: () => [['A', '내일 쓸 진행안과 배치도가 귀퉁이까지 맞춰 쌓여 있다. 서윤이가 정리했나 보다.']],
    ex_photo: () => [['A', '1998년 축제 사진이다. 학생들이 별을 둘러싸고 웃고 있다.'], ['B', '머리 모양 좀 봐! 근데 다들 진짜 신나 보인다.', 'smile']],
    ex_info: () => [['SYS', '전시 안내문: "별의 상징과 원목 받침대 (1998)\n— 그해 축제에 참가한 학생 모두가 함께 만든 트로피"'], ['A', '한 사람이 아니라, 모두가 만든 별이구나.']],
    ex_guestbook: () => [['A', '방명록이다. 옆에는 내일 쓸 출입 기록부가 새로 끼워져 있다. 아직 아무 이름도 없다.']],
  };
  const EVE_HUSH = ['h_schedule', 'h_broadcast', 'h_lockers', 'h_prep', 'h_vending'];
  function talk(id) { return pre() && EVE_T[id] ? EVE_T[id]() : T[id](); }
  function look(id) {
    if (pre()) {
      if (eveN() >= 9 && EVE_HUSH.includes(id)) return [['B', '구경은 나중에! 방송에서 지금 즉시 오라고 했잖아.', 'serious']];
      if (EVE_LOOK[id]) return EVE_LOOK[id]();
    }
    return T[id] ? T[id]() : [['A', '특별한 것은 없다.']];
  }
  // 문 — 이 구간에서는 할 일과 관계없는 문을 지금 열지 않는다. {go:함수} 이면 이동 대신 장면을 시작한다. null 이면 평소처럼 이동.
  function gate(it) {
    if (!pre()) return null;
    const to = it.to, e = eveN();
    if (e >= 9) return to === 'council' ? null : { say: [['B', '학생회실부터 가야 해. 지금 즉시래!', 'serious']] };
    if (G.map.id === 'council') return e === 3 ? { say: [['B', '잠깐, 별은 챙겨 가야지! 탁자 위에 있어.', 'smile']] } : null;
    if (G.map.id === 'exhibit') return e < 6 ? { say: [e === 4 ? ['A', '별부터 진열장에 넣어야 해.'] : ['A', '잠깐. 자물쇠가 잠겼는지 확인하고 가자.']] } : null;
    if (e === 1) return { say: [['A', '하린이부터 찾자. 복도 오른쪽에서 포스터를 붙이고 있을 거야.']] };
    if (e === 2) return to === 'council' ? null : { say: [['B', '학생회실 먼저! 선생님 기다리셔.', 'normal']] };
    if (e === 4) return to === 'exhibit' ? null : { say: [['B', '그쪽 아니야! 별은 전시실로. 복도 왼쪽 끝이야.', 'smile']] };
    if (e === 6) return to === 'playground' ? { go: () => G.eve.home() } : to === 'council' ? null : { say: [['B', '오늘 할 일은 끝! 집에 가자, 집에.', 'smile']] };
    return { say: [['A', '아직 할 일이 남았다.']] };
  }
  // 가까이 갔을 때의 한마디(전날)
  const EVE_NEAR = { MJ: () => carrying() ? '바닥 케이블 조심. 두 걸음 앞.' : '전시실 스피커에 잡음이 있어. 내일 아침 8시 55분에 볼 거야.', DY: () => carrying() ? '내가 들까? …알았어, 안 뛸게!' : '이 케이블 몇 번째 감는 건지 모르겠다…',
    JH: () => carrying() ? '우와… 별이다.' : '여, 여기 물기 있어요. 조심하세요.', SA: () => carrying() ? '잠깐만! 1초만 보여 줘!' : '반짝이 구슬 삼백 개, 다 셌다!', T1: () => eveN() === 4 ? '마침 열어 뒀다. 이안이가 넣어 보겠니?' : null, T2: () => null };
  // 전날에만 보이는 소품: 탁자 위의 별, 진열장 안의 별 / 아직 없는 흔적은 숨긴다
  { const o = MAPS.hallway.props; MAPS.hallway.props = ev => o(ev).filter(p => !(pre() && p.p === 'thread')); }
  { const o = MAPS.council.props; MAPS.council.props = ev => {
      const L = o(ev), e = eveN(); if (!pre() || e > 3) return L;
      const t = L.find(p => p.inter && p.inter.id === 'co_table'); if (!t) return L;
      const it = Object.assign({}, t.inter, e === 3 ? { id: 'eve_star', name: '별의 트로피', rect: [15.2, 12.0, 3.8, 2.2] } : {});
      return L.map(p => p === t ? Object.assign({}, t, { inter: it, o: { papers: 2 } }) : p).concat([{ p: 'starSmall', x: 16.4, y: t.y - 0.95, w: 1.25, h: 1.625, sortAt: t.y + t.h + 0.01 }]);
    }; }
  { const o = MAPS.exhibit.props; MAPS.exhibit.props = ev => o(ev).map(p => p.p === 'glassCase' && pre() && eveN() >= 5 && eveN() < 9 ? Object.assign({}, p, { o: { star: true } }) : p); }

  /* ---------------- 관계 대화: "사건 말고 다른 이야기"(선택) ----------------
     인물의 일상·고민·서로에 대한 생각. 단서나 판정과 무관하고, 사건 진행에 따라 새 이야기가 열린다. */
  const TALKS = {
    SY: [
      { t: '회장은 할 만해?', if: () => !has('c8'), s: [['SY', '할 만해서 하는 건 아니야. …농담이야. 반만.', 'smile'], ['SY', '누가 실망하는 얼굴을 보는 게 제일 힘들어. 그래서 먼저 다 확인해 두는 거고.', 'normal'], ['A', '…나도 세 번씩 확인해.'], ['SY', '알아. 그래서 너한테 배치를 맡겼지.', 'smile']] },
      { t: '나리랑은 언제부터 친했어?', s: [['SY', '1학년 첫날. 허락도 없이 내 공책에 별을 그려 놨어.', 'smile'], ['SY', '지우려고 했는데… 잘 그렸더라고. 그 공책, 아직 갖고 있어.', 'smile']] },
      { t: '우리한테 맡겨도 되는 일 없어?', if: () => has('c8'), s: [['SY', '……', 'sad'], ['SY', '누가 그렇게 물어봐 준 건 오랜만이네. …고마워. 조금만 더 생각해 볼게.', 'sad']] },
    ],
    NR: [
      { t: '서윤이랑은 어떻게 친해졌어?', s: [['NR', '첫날 짝이었어. 공책이 너무 하얗길래 별 하나 그려 줬지. 엄청 째려보더라!', 'smile'], ['NR', '근데 다음 날 보니까 그 장을 안 찢었더라고. 그때 알았지. 아, 얘 괜찮은 애다.', 'smile']] },
      { t: '수아랑 색깔로 싸웠다며?', s: [['NR', '싸운 거 아니거든? 토론이거든! 난 보라, 수아는 노랑.', 'serious'], ['NR', '걔는 목소리를 절대 안 높이면서 끝까지 안 져. 그래서 둘 다 넣었어. 결과물은? 완벽.', 'smile']] },
      { t: '서윤이가 걱정돼', if: () => has('c8'), s: [['NR', '…나도. 걔가 입 꾹 다물 땐 혼자 감당하려고 그러는 거야. 1학년 때도 그랬어.', 'worry'], ['NR', '가서 확 물어볼까 하다가 참았어. 너희가 하던 거 마저 해. 대신 마지막엔 나도 불러.', 'serious'], ['B', '응. 꼭 부를게.', 'normal']] },
    ],
    MJ: [
      { t: '왜 그렇게 꼼꼼히 기록해?', s: [['MJ', '작년 축제 때 방송이 끊겼어. 다들 "잠깐"이었다고 하는데, 몇 초였는지는 아무도 몰랐지.', 'normal'], ['MJ', '41초였어. 녹음 파일로 셌거든. 모르면 고칠 수도 없잖아.', 'serious'], ['A', '…그 말, 적어 둬도 돼?']] },
      { t: '도윤이랑 잘 맞아?', s: [['MJ', '걔는 계획이 없고 난 계획밖에 없어. 그래서 시간이 맞아.', 'normal'], ['MJ', '어제 케이블도 네 번 왕복한 거 맞아. 본인한텐 세 번 반이라고 했지만.', 'smile'], ['B', '그걸 왜 숨겨?', 'smile'], ['MJ', '우쭐해하면 다섯 번째에서 넘어지거든.', 'normal']] },
      { t: '지호랑은 어떻게 알아?', s: [['MJ', '매일 8시 20분에 방송실 앞을 쓸어. 한 번도 안 늦어.', 'normal'], ['MJ', '인사는 늘 내가 먼저 해. 안 그러면 십 분씩 망설이더라고.', 'smile']] },
    ],
    JH: [
      { t: '기억력이 좋구나', s: [['JH', '청소하다 보면… 어제랑 다른 게 보여요. 의자가 한 칸 옮겨졌다든가.', 'normal'], ['A', '나도 그래. 남들은 잘 모르더라.'], ['JH', '서, 선배도요? …저만 이상한 줄 알았어요.', 'smile']] },
      { t: '말하기 어려울 땐 어떻게 해?', s: [['JH', '제 말 때문에 누가 혼나면 어떡하지… 그 생각이 먼저 들어요.', 'worry'], ['B', '그럼 본 것만 말하면 돼. 누가 나쁜지까지 말할 필요는 없어.', 'smile'], ['JH', '본 것만… 네. 그건 할 수 있을 것 같아요.', 'normal']] },
      { t: '아까 말해 줘서 고마워', if: () => said('JH_admit'), s: [['JH', '혼날 줄 알았어요. 근데 화를 안 내셔서… 그게 더 놀랐어요.', 'normal'], ['A', '늦게라도 말하는 게 더 어려운 거야.'], ['JH', '…다음엔 처음부터 말할게요.', 'smile']] },
    ],
    DY: [
      { t: '축제 준비 힘들었지?', s: [['DY', '힘들긴! …사실 새벽에 나와서 천막 말뚝 다 다시 박았어. 바람 분다길래.', 'normal'], ['DY', '넘어지면 사람 다치잖아. 그런 건 웃어넘길 일이 아니거든.', 'serious'], ['DY', '이거 비밀이다? 나 이미지 관리해야 돼.', 'smile']] },
      { t: '민준이는 어떤 애야?', s: [['DY', '시계가 사람이 된 애. 근데 내가 케이블에 걸려 넘어졌을 때 제일 먼저 뛰어온 것도 걔야.', 'smile'], ['DY', '"4초 만에 왔어" 이러는 거 있지. 누가 물어봤냐고~', 'smile']] },
    ],
    SA: [
      { t: '나리랑 준비하면서 재밌었어?', s: [['SA', '나리는 떠오르면 바로 자르고 보거든. 난 뒤에서 조각을 주워 맞추고.', 'smile'], ['SA', '근데 그렇게 남은 조각으로 만든 게 제일 예쁘더라. 봐, 이 별도 그거야.', 'smile']] },
      { t: '힘들 땐 어떻게 해?', s: [['SA', '구슬을 하나씩 세. 백 개쯤 세면 괜찮아져.', 'normal'], ['SA', '…오늘은 오전에만 이백 개 셌어. 다들 나한텐 힘들다는 말을 잘 하는데, 난 할 데가 없어서.', 'worry'], ['B', '그럼 이제 나한테 해! 나 듣는 것도 잘해.', 'smile'], ['SA', '…정말? 그럼 다음엔 백 개만 세야겠다.', 'smile']] },
    ],
    T1: [
      { t: '저희가 잘하고 있는 걸까요?', if: () => flag('introDone'), s: [['T1', '답을 찾았는지는 모르겠다만, 좋은 질문을 하고 있더구나. 그거면 된다.', 'normal']] },
      { t: '서윤이는 어떤 회장이에요?', if: () => flag('introDone'), s: [['T1', '맡긴 일은 반드시 해 오는 학생이지. 그래서 가끔은, 덜 맡겨야 하나 싶기도 하다.', 'normal'], ['T1', '너희는 힘들면 힘들다고 말하렴. 그것도 학생회 일이다.', 'normal']] },
    ],
    T2: [
      { t: '나리는 어떤 학생이에요?', if: () => flag('introDone'), s: [['T2', '손이 생각보다 먼저 움직이는 아이란다. 그래서 놀라운 걸 만들고, 그래서 뒷정리는 내가 하지.', 'smile'], ['NR', '선생님, 저 여기 있거든요?', 'surprise']] },
      { t: '민준이랑 무대 세울 때 어땠어요?', if: () => flag('introDone'), s: [['T2', '나사 하나까지 번호를 붙여 왔더구나. 나중에 풀 때 편하라고.', 'smile'], ['T2', '세우기도 전에 풀 생각을 하다니, 대단하지?', 'smile']] },
    ],
  };
  for (const id of Object.keys(TALKS)) {
    const o = T[id];
    T[id] = () => {
      const steps = o(), L = TALKS[id].filter(x => !x.if || x.if());
      if (!flag('introDone') || flag('trophyBack') || !L.length) return steps;
      return addChoice(steps, { t: '사건 말고 다른 이야기', s: [{ c: [...L.map(x => ({ t: x.t, s: x.s })), { t: '아니야, 됐어', s: [] }] }] });
    };
  }

  /* ---------------- 이안과 하린이 나누는 짧은 말(말풍선, 장소마다 1번, 저장됨) ----------------
     곁에 있으면 서로의 말풍선으로, 떨어져 있으면 통화 말풍선으로 나온다. near: 같은 자리에 있어야 어울리는 말. */
  const WALK = [
    { id: 'ex1', map: 'exhibit', if: () => has('c1'), L: [['A', '어제 바로 이 자리에 서 있었는데.'], ['B', '…우리가 넣은 별이잖아. 우리가 찾자.']], n: true },
    { id: 'hw1', map: 'hallway', if: () => has('c2'), L: [['B', '서윤이랑은 작년부터 학생회 같이 했는데…'], ['A', '그래서 더 제대로 확인해야 해.']] },
    { id: 'hw2', map: 'hallway', if: () => has('c4'), L: [['B', '지호, 엄청 떨면서도 끝까지 말해 줬어.'], ['A', '네가 먼저 물어봐 준 덕분이야.']] },
    { id: 'hw3', map: 'hallway', if: () => has('c8'), L: [['B', '있잖아, 의심하는 거… 생각보다 힘들다.'], ['A', '나도. 그래서 사실만 적고 있어.']] },
    { id: 'li1', near: true, map: 'library', if: () => true, L: [['B', '(소곤소곤) 여기선 조용히 해야 해.'], ['A', '…네 목소리가 더 커.']] },
    { id: 'ar1', map: 'art', if: () => true, L: [['B', '나리 앞치마, 아침보다 색이 늘었어.'], ['A', '네 가지에서 여섯 가지로.'], ['B', '그걸 셌어?!']] },
    { id: 'bc1', map: 'broadcast', if: () => true, L: [['B', '버튼 눌러 보고 싶다…'], ['A', '누르면 민준이가 3초 안에 올걸.']] },
    { id: 'pg1', map: 'playground', at: [36, 11, 6], if: () => true, L: [['A', '대기 줄이 트랙을 안 넘네. 배치도대로야.'], ['B', '세 번 고친 보람이 있다니까!']] },
    { id: 'pg2', near: true, map: 'playground', at: [21, 57, 5], if: () => true, L: [['B', '이 냄새는… 고문이야.'], ['A', '별 찾으면 두 접시 사 줄게.'], ['B', '세 접시!']] },
    { id: 'pg3', near: true, map: 'playground', at: [32, 59.5, 5], if: () => true, L: [['B', '봤어? 방금 내 포스터 찍고 갔어! 열세 명째!'], ['A', '계속 세고 있었구나.']] },
    { id: 'pg4', map: 'playground', at: [36, 35, 5], if: () => true, L: [['A', '받침대 자리가 비어 있으니까 더 커 보여.'], ['B', '저녁엔 꼭 채우자.']] },
    { id: 'pg5', near: true, map: 'playground', at: [12, 18, 4], if: () => true, L: [['B', '수아네 부스는 웃음소리가 밖까지 들려.'], ['A', '이따 하나 만들자. 키링.']] },
    { id: 'pg6', near: true, map: 'playground', at: [12, 34, 6], if: () => true, L: [['B', '우리 트랙 한 바퀴 뛸까? 머리 식힐 겸!'], ['A', '…걷자.']] },
    { id: 'pg7', map: 'playground', if: () => phaseN() >= 5, L: [['B', '벌써 노을이네. 우리 진짜 하루 종일 걸었다.'], ['A', '혼자였으면 반도 못 왔을 거야.']] },
  ];

  /* ---------------- 하린의 독립 조사 ----------------
     단계(quest().n)마다 맡은 맵과 미리 정한 순회 지점. 이동·연출은 main.js 'HB'.
     지점: x, y, d(보는 방향), w(머무는 초), bark(혼잣말), talk(말을 걸었을 때 첫마디). report: "뭐 좀 찾았어?"의 답.
     이미 알려진 것·느낀 것만 말한다. 아직 찾지 않은 단서의 위치, 범인, 동기는 말하지 않는다. */
  const HB_STAGE = {
    2: () => ({ map: 'hallway', pts: [
      { x: 23.4, y: 6.8, d: 3, w: 7, bark: '일정표는 어제랑 똑같고…', talk: isNew() ? '어제 별 들고 지나간 길, 거꾸로 되짚어 보는 중이야.' : '전시실에서 나가는 길을 따라가 보는 중이야.' },
      { x: 12.0, y: 10.4, d: 0, w: 6, bark: '이쪽 바닥은 깨끗하네.', talk: '어디 부딪힌 자국은 없나 보고 있었어.' },
      { x: 9.0, y: 7.4, d: 3, w: 6, bark: '사물함 쪽도 이상 없음!', talk: '사물함은 함부로 못 여니까 겉만 봤어. 억지로 연 데는 없더라.' } ],
      report: isNew() ? [['B', '어제 우리가 지나온 길은 다 봤어. 부딪힌 자국도, 떨어진 조각도 안 보여.', 'normal'], ['A', '고마워. 그럼 별을 넣은 뒤부터 보면 되겠다.']]
        : [['B', '복도 쪽엔 눈에 띄는 게 없어. 조용해서 더 이상해.', 'normal'], ['A', '고마워. 나도 하나씩 확인해 볼게.']] }),
    3: () => ({ map: 'playground', pts: [
      { x: 39.4, y: 11.2, d: 2, w: 6, bark: '안내판 보는 분들한테도 물어봐야지.', talk: '여기 서 있으면 손님들이 먼저 말을 걸어. 물어보기 딱 좋아!' },
      { x: 17.4, y: 18.3, d: 1, w: 6, bark: '수아네는 오늘도 북적북적하네.', talk: '줄 선 사람들한테 물어보고 있어. 다들 키링에 정신이 팔렸더라.' },
      { x: 12.4, y: 34.0, d: 2, w: 5, bark: '운동장, 진짜 넓다…', talk: '트랙 따라 한 바퀴 돌아보는 중! 걸어서.' },
      { x: 24.4, y: 57.4, d: 1, w: 6, bark: '배고프… 아니, 조사 중. 조사 중.', talk: '떡볶이 사러 온 거 아니야! …줄 선 사람들한테 물어보러 온 거야.' },
      { x: 29.6, y: 60.4, d: 2, w: 6, bark: '내 포스터 앞에 사람이 제일 많네!', talk: '포스터 구경하는 손님들한테 물어봤어. 다들 별을 실제로 본 적은 없대.' } ],
      report: [['B', '손님들한테 쭉 물어봤는데, 별을 들고 가는 사람을 봤다는 말은 없었어.', 'normal'], ['A', '못 봤다는 거지, 없었다는 뜻은 아니니까. 그대로 기억해 두자.'], ['B', '역시 꼼꼼해. 난 계속 물어볼게!', 'smile']] }),
    4: () => ({ map: 'library', pts: [
      { x: 9.6, y: 6.8, d: 3, w: 7, bark: '와, 다들 활짝 웃고 있네.', talk: '옛날 축제 사진 보고 있었어. 다들 별이랑 같이 찍었더라.' },
      { x: 28.2, y: 6.6, d: 1, w: 6, bark: '축제 책은… 이쪽엔 없고.', talk: '책이 너무 많아. 제목만 읽었는데 벌써 눈이 아파.' },
      { x: 26.0, y: 19.8, d: 2, w: 6, bark: '신문 글씨, 진짜 작다…', talk: '학교 신문도 훑어보는 중이야. 사건 얘기는 아직 없네.' } ],
      report: has('c7') ? [['B', '네가 보여 준 기록집 말이야. 읽고 나니까 사진이 다르게 보여.', 'normal'], ['A', '…응. 나도 그래.']]
        : [['B', '사진만 봐도 시간이 다 가. 다들 별을 정말 아꼈나 봐.', 'smile'], ['B', '글로 된 자료는 네가 직접 읽는 게 나을걸? 난 세 줄이면 졸려.', 'smile']] }),
    5: () => ({ map: 'exhibit', pts: [
      { x: 14.5, y: 12.3, d: 2, w: 7, bark: isNew() ? '어제는 여기 있었는데.' : '여기가 별 자리인데.', talk: '사람들 얘기를 듣고 나서 보니까, 빈 진열장이 다르게 보여.' },
      { x: 10.2, y: 6.6, d: 1, w: 6, bark: '1998년에도 다들 신났었구나.', talk: '옛날 사진 보면서 머리 식히는 중이야.' },
      has('r0') ? { x: 31.4, y: 9.2, d: 3, w: 6, bark: '08시 55분, 09시 20분…', talk: '출입 기록부 다시 읽는 중이야. 순서대로 적혀 있으니까 그림이 그려져.' }
        : { x: 31.4, y: 9.2, d: 3, w: 6, bark: '별 그림을 그려 둔 손님도 있네.', talk: '방명록 구경 중이야. 손님들 글씨가 다 귀여워.' } ],
      report: [['B', '새로 나온 건 없어. 그래도 처음 자리로 돌아오니까 머리가 정리돼.', 'normal'], ['A', '나도 막히면 처음부터 다시 봐.'], ...(flag('bOpinion') ? [] : [['B', '그럼 내 생각도 들어 볼래? 할 말 많아!', 'smile']])] }),
    6: () => ({ map: 'playground', pts: [
      { x: 43.6, y: 35.2, d: 1, w: 7, bark: '저 받침대 위가 별 자리인데.', talk: '무대 가운데는 그대로 비워 뒀대. 별 자리니까.' },
      { x: 44.0, y: 38.8, d: 1, w: 6, bark: '맨 앞자리, 맡아 놨어!', talk: '맨 앞자리 맡아 놨어. 늦으면 안 되는 거 알지?' },
      { x: 46.2, y: 31.8, d: 3, w: 5, bark: '무대 뒤도 바쁘네.', talk: '준비하는 사람들 방해 안 되게 살짝만 보고 있어.' } ],
      report: [['B', '무대는 준비가 거의 끝났어. 이제 네가 정리한 얘기를 들을 차례야.', 'normal'], ['A', '…수첩부터 한 번 더 보고.']] }),
  };
  function harin() { if (!flag('introDone') || flag('trophyBack')) return null; const n = Math.max(2, quest().n), H = HB_STAGE[n](); H.key = n; return H; }
  // 사건 전 하린이 기다리는 자리(맵·진행마다 하나). start: 이안과 함께 들어왔을 때 걸어가기 시작하는 곳
  function bPost(map) {
    if (flag('introDone')) return null;
    if (!isNew()) return flag('prologueDone') && map === 'playground' ? { key: 'lb', x: 39.4, y: 11.2, d: 2 } : null; // 예전 저장: 안내판 옆
    const e = eveN(), P = {
      hallway: { 1: [30.2, 5.9, 3], 2: [18.4, 9.2, 1], 3: [18.4, 9.2, 1], 4: [8.6, 9.4, 1, 17.8, 8.8], 5: [8.6, 9.4, 1], 6: [23.8, 14.4, 1, 8.4, 8.4], 9: heard() ? [13.6, 6.9, 2] : null },
      council: { 2: [18.2, 17.5, 3, 19.7, 19.6], 3: [20.6, 15.6, 1], 4: [20.6, 19.6, 1], 9: [17.9, 15.7, 3, 19.7, 19.6] },
      exhibit: { 4: [22.8, 15.0, 1, 19.8, 19.6], 5: [22.8, 15.0, 1], 6: [20.6, 19.6, 1] },
    }[map], q = P && P[e]; if (!q) return null;
    return { key: map + e, x: q[0], y: q[1], d: q[2], start: q.length > 3 ? [q[3], q[4]] : null };
  }
  // 이전 버전에서 조사 중이던 저장을 이어할 때 한 번만 나오는 짧은 장면
  const SPLIT = () => [
    ['B', '이안아, 여기서부턴 따로 돌아 보자! 둘이 같은 것만 보고 있잖아.', 'normal'],
    ['B', '영상 통화는 켜 둘게. 네가 보는 건 나한테도 보여 줘.', 'smile'],
    ['A', '좋아. 나눠서 보자. 뭐 있으면 바로 말하고.'],
    { fn: () => setF('split') },
  ];

  /* ---------------- 후일담: 폐회식이 끝난 뒤(END2 다음, 결과 화면 앞) ---------------- */
  const EPILOGUE = [
    ['DY', '자, 의자부터 접자! 제일 많이 접는 사람이 마지막 떡볶이 가져가기!', 'smile'],
    ['MJ', '떡볶이는 18시 2분에 다 팔렸어. 하늘이한테 확인했고.', 'normal'],
    ['DY', '그걸 왜 이제 말해!', 'surprise'],
    ['SA', '우리 부스에 어묵 남겨 뒀어. 열 개니까 싸우지 말고.', 'smile'],
    ['JH', '저, 저 의자 스무 개 접었어요… 아, 자랑하려던 건 아니고요.', 'worry'],
    ['MJ', '스무 개 맞아. 나도 셌어.', 'smile'],
    ['NR', '서윤아, 그 상자 또 혼자 들고 있지?', 'serious'],
    ['SY', '……', 'normal'],
    ['SY', '응. 무거워. 같이 들어 줘.', 'smile'],
    ['NR', '…와. 너 방금 뭐라고 했어? 민준아, 지금 거 기록했지?', 'surprise'],
    ['MJ', '18시 17분 5초.', 'smile'],
    ['T1', '서윤아, 다음 주에 나랑 이야기 좀 하자. 혼내려는 게 아니라, 일을 나누는 법에 대해서.', 'normal'],
    ['SY', '네, 선생님. 저도 여쭤보고 싶은 게 있어요.', 'normal'],
    ['T2', '받침대는 내가 한 번 더 봐 줄게. 그래도 퍼티를 제법 잘 발랐더구나.', 'smile'],
    ['B', '있잖아, 이안아. 내년 축제엔 우리 뭐 하지?', 'smile'],
    ['A', '…전시실 배치부터 다시 할래. 별 앞에 다 같이 설 수 있게.'],
    ['B', '또 일이야? …근데 그거, 좋다.', 'smile'],
  ];
  return { mission, harin, bPost, SPLIT, EVE, EPILOGUE, WALK, TALKS, isNew, eveN, pre, scene, bgm, clock, goalText, talk, look, gate, carrying, PAIRS, FACTS, STATEMENTS, TOPICS, TIMELINE, SUSPECTS, WITNESSES, react, DEDUCE13, FEST, said, PEOPLE, NOTE_PEOPLE, CLUES, CLUE, KEYS, MAPS, T, DEDUCE, END1, END2, objective, quest, GOAL, SIDE, ready, INTRO, BARK, MAPX, pos, OPENING, PHASES, phaseN, PG13 };
})();
