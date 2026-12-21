import { useId } from 'react';
import Image from 'next/image';
import { IoCafeOutline, IoCameraOutline, IoHeartOutline, IoHomeOutline } from 'react-icons/io5';
import type { TasteAnswer, TasteQuestion, TasteRound } from 'apis/tasteApi';
import illustration from 'assets/defaultMainImg.png';
import heart from 'assets/HeartIcon.png';
import { pickedChoices } from './answers';
import styles from './taste.module.css';

const topics = {
  TASTE: ['취향', IoCafeOutline],
  MEMORY: ['둘만의 추억', IoCameraOutline],
  AFFECTION: ['감정과 애정 표현', IoHeartOutline],
  LIFE: ['생활과 가치관', IoHomeOutline],
} as const;

export function Topic({round}: {round: TasteRound}) {
  const [label, Icon] = topics[round.question.topic];
  const date = round.issuedAt.slice(0, 10);
  const [year, month, day] = date.split('-').map(Number);
  const thisYear = new Date(Date.now() + 9 * 3600000).getUTCFullYear();
  return <div className={styles.topic}>
    <Icon size={16} aria-hidden/>{label}
    <time dateTime={date}>{year !== thisYear && year + '년 '}{month}월 {day}일</time>
  </div>;
}

export function Prompt({round}: {round: TasteRound}) {
  return <div className={styles.ask}>
    <Topic round={round}/>
    <h2 className={`vvue-type-memory-name ${styles.question}`} id="prompt">{round.question.prompt}</h2>
  </div>;
}

// Crop the two bears out of VVUE's existing home illustration.
function Bears({face}: {face?: 'me' | 'partner'}) {
  const clipId = useId();
  return <svg aria-hidden viewBox={face ? `${face === 'me' ? 24 : 634} 1127 590 590` : '0 1120 1242 665'}>
    <defs>
      <clipPath id={clipId}>
        <path d="M10 1550 Q17 1506 55 1508 Q41 1380 118 1290 Q70 1233 133 1197 Q173 1175 202 1217 Q334 1178 436 1224 Q482 1186 511 1247 L507 1287 Q552 1368 549 1439 Q620 1445 568 1528 L553 1536 Q558 1607 512 1634 Q499 1674 476 1697 Q511 1759 519 1803 L115 1803 Q123 1765 137 1743 Q48 1698 47 1600 Q12 1594 10 1550Z"/>
        <path d="M690 1503 Q651 1400 714 1294 Q676 1230 740 1209 Q769 1203 788 1225 Q878 1157 1009 1198 Q1037 1148 1090 1187 Q1136 1220 1096 1266 Q1184 1340 1177 1459 Q1160 1585 1066 1636 Q1124 1705 1139 1827 L719 1841 L735 1756 Q717 1701 784 1657 Q645 1613 690 1503Z"/>
      </clipPath>
    </defs>
    <image href={illustration.src} width="1242" height="2688" clipPath={`url(#${clipId})`}/>
  </svg>;
}

export function Mascots() {
  return <div className={styles.mascots} aria-hidden>
    <Bears/>
    <Image src={heart} alt="" width={20} height={20} unoptimized/>
  </div>;
}

export function AnswerContent({answer, question, card}: {
  answer: TasteAnswer;
  question: TasteQuestion;
  card?: boolean;
}) {
  if (answer.deleted) return <p>삭제한 답이에요</p>;
  const ranked = question.answer.kind === 'RANK';
  const picks = pickedChoices(question, answer);
  return <>
    {answer.body ? <div className={'whitespace-pre-wrap ' + (card ? 'vvue-type-note ' + styles.written : '')}>{answer.body}</div>
      : <div className={picks.length > 1 || ranked ? styles.picks : styles.single}>
        {picks.map((choice, index) => <div key={choice.id}>
          {ranked && <span className={styles.number}>{index + 1}<span className="sr-only">위</span></span>}
          <span aria-hidden>{choice.emoji}</span>{choice.text}
        </div>)}
      </div>}
    {answer.note && (card ? <blockquote className="vvue-type-note">“{answer.note}”</blockquote>
      : <p className="mt-2.5 whitespace-pre-wrap border-t border-navy-700/10 pt-2.5 text-[.9375rem]">{answer.note}</p>)}
  </>;
}

export function Reply({round, mine}: {round: TasteRound; mine?: boolean}) {
  const owner = mine ? 'me' : 'partner';
  const answer = mine ? round.myAnswer : round.revealed ? round.partnerAnswer : null;
  if (!answer) return null;
  return <article className={styles.reply + (mine ? ' ' + styles.mine : '')}>
    <b className="vvue-type-label">
      <span className={styles.face}><Bears face={owner}/></span>
      {round[owner].nickname}
    </b>
    <div><AnswerContent question={round.question} answer={answer}/></div>
  </article>;
}
