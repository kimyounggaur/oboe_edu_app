import type { Step } from '../model/types';
import type { FingeringId } from './fingerings';

export interface Lesson {
  readonly id: string;
  readonly chain: readonly FingeringId[];
  readonly title: string;
  readonly lead: string;
  readonly steps: readonly Step[];
  readonly tip: string;
  readonly back?: string;
}

/** 26컷 대본 4부(22~26번)의 연결 동작 다섯 가지. 말은 대본의 나레이션을 그대로 따른다 */
export const LESSONS: readonly Lesson[] = [
  {
    id: 'half', chain: ['D4', 'D5'], title: '레 → 높은 레', lead: '검지는 뜨지 않아요',
    steps: [
      { who: '키 누르기 유지', what: '검지가 키에서 통째로 뜨지 않게 해요' },
      { who: '작은 구멍 열기', what: '검지를 작게 움직여 구멍만 열어요', spot: 'half' },
      { who: '나머지는 그대로', what: '왼손 중지·약지와 오른손 세 손가락은 계속 눌러요' },
    ],
    tip: '반 구멍(하프홀)은 정확히 절반을 가리는 것이 아니에요. 작은 구멍이 충분히 열리는지 선생님과 확인하세요.',
    back: '돌아갈 때는 키를 누른 채 작은 구멍을 다시 덮어요.',
  },
  {
    id: 'three', chain: ['D5', 'E5'], title: '높은 레 → 높은 미', lead: '세 동작을 한 번에',
    steps: [
      { who: '왼손 검지', what: '작은 구멍을 다 덮어요. 키는 계속 눌러요', spot: 'half' },
      { who: '왼손 엄지', what: '1번 옥타브 키를 눌러요. 검지와 한 동작처럼 맞물려요', spot: 'oct1' },
      { who: '오른손 약지', what: '놓아요. 검지와 중지는 그대로예요' },
    ],
    tip: '손가락이 따로 도착하면 음이 잠깐 갈라질 수 있어요. 느린 속도에서 두 음을 이어 보세요.',
    back: '돌아갈 때는 반대로 해요. 1번 놓기, 반 구멍 열기, 오른손 약지 누르기. 숨은 끊지 않아요.',
  },
  {
    id: 'side', chain: ['G5', 'A5'], title: '높은 솔 → 높은 라', lead: '뒤 키에서 옆 키로',
    steps: [
      { who: '왼손 약지', what: '놓아요' },
      { who: '왼손 검지 옆면', what: '2번 옥타브 키를 눌러요. 구멍은 덮은 채예요', spot: 'oct2' },
      { who: '왼손 엄지', what: '1번 옥타브 키를 놓아요', spot: 'oct1' },
    ],
    tip: '손 전체를 잡아당기지 말고 검지 옆면이 닿도록 작게 움직여요. 반 구멍으로 바꾸는 동작이 아니에요.',
    back: '1번 키를 계속 눌러도 되는 악기도 있어요. 자기 악기와 선생님의 방식에 맞춰 확인하세요.',
  },
  {
    id: 'three-f', chain: ['F4', 'F4_alt1', 'F4_alt2'], title: '파의 세 가지 운지', lead: '앞뒤 음과 악기에 맞춰 골라요',
    steps: [
      { who: '오른손 파 키', what: '기본형이에요. 미와 파를 이을 때 써요', spot: 'fR' },
      { who: '왼손 파 키', what: '왼손 새끼로 눌러요. 이 키가 있는 악기에서만 써요', spot: 'pinkyL' },
      { who: '포크 파', what: '오른손 검지와 약지는 누르고 중지는 놓아요' },
    ],
    tip: '레나 미♭처럼 오른손 약지의 주 키를 쓰는 음과 이을 때는 왼손 파 키나 포크 파가 유용해요.',
    back: '높은 파는 세 운지에 1번 옥타브 키를 더해요. 포크 파의 음색 차이는 선생님과 확인하세요.',
  },
  {
    id: 'si-do-re', chain: ['B4', 'C5', 'D5'], title: '시 → 높은 도 → 높은 레', lead: '시·도·레 연결',
    steps: [
      { who: '시에서 도', what: '왼손 검지는 그대로, 오른손 검지만 눌러요' },
      { who: '도에서 레', what: '네 손가락을 누르며 반 구멍을 열어요', spot: 'half' },
    ],
    tip: '손가락이 높은 곳에서 출발하지 않도록 키 가까이에 준비하세요.',
    back: '내려갈 때는 반대로, 반 구멍을 덮고 네 손가락을 함께 놓아요. 옥타브 키는 계속 놓아요.',
  },
];
