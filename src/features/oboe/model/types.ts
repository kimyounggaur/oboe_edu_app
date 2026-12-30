/** 음 묶음: 낮은 계이름(Ctrl), 높은 계이름(Shift), 반음(Alt) */
export type Bank = 'low' | 'high' | 'semi';

/** 33 운지에서 누르는 키. 3D 자료와 운지 그림의 이름과 같다 */
export type KeyId =
  | 'lh1' | 'lh2' | 'lh3' | 'rh1' | 'rh2' | 'rh3'
  | 'oct1' | 'oct2' | 'gsL' | 'ebL' | 'fL' | 'gsR' | 'fR' | 'lowC' | 'lowCs' | 'ebR';

/** 크게 볼 곳. 3D 화면의 보는 자리 key-… 와 같다 */
export type Spot = 'pinkyL' | 'pinkyR' | 'half' | 'oct1' | 'oct2' | 'gsR' | 'fR';

export interface Fingering {
  readonly pitch: string;
  readonly name: string;
  readonly midi: number;
  readonly on: readonly KeyId[];
  /** 왼손 검지가 반 구멍(하프홀)인지 */
  readonly half: boolean;
  /** 다른 운지의 이름. 기본 운지는 빈 글 */
  readonly way: string;
  readonly spots: readonly Spot[];
}

/** 손가락: L 왼손, R 오른손. T 엄지, 1 검지, 2 중지, 3 약지, 4 새끼(교재의 번호와 같다) */
export type Finger = 'LT' | 'L1' | 'L2' | 'L3' | 'L4' | 'R1' | 'R2' | 'R3' | 'R4';

export interface Change {
  readonly finger: Finger;
  readonly kind: 'half' | 'cover' | 'release' | 'move' | 'press';
  readonly from?: KeyId;
  readonly to?: KeyId;
}

/** 바꾸는 일 하나: 「오른손 약지」 「떼요」 */
export interface Step {
  readonly who: string;
  readonly what: string;
  readonly spot?: Spot;
}
