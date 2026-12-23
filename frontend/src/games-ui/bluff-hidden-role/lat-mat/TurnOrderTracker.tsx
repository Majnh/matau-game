import { useRef } from "react";
import { BookOpen, X } from "lucide-react";
import type { LocaleCode, RoomPlayerSeat } from "../../../contracts";
import type { RoyalView } from "../../../contracts/games";
import { royal } from "./i18n";

interface TurnOrderTrackerProps {
  view: RoyalView;
  seats: readonly RoomPlayerSeat[];
  myPlayerId: string;
  locale: LocaleCode;
  history: readonly string[];
}

export function describeCurrentStep(
  v: RoyalView,
  nameOf: (id?: string | null) => string,
  me: string,
  l: LocaleCode
): { tone: "my-turn" | "alert" | "wait"; title: string; detail: string } {
  const vi = l === "vi";
  const isPendingMe = v.pending.includes(me);
  const actorName = nameOf(v.actor);

  if (v.phase === "act") {
    if (isPendingMe) {
      return v.forced
        ? {
            tone: "alert",
            title: vi ? "🔥 TỚI LƯỢT BẠN — BẮT BUỘC ĐẢO CHÍNH!" : "🔥 YOUR TURN — MANDATORY COUP!",
            detail: vi
              ? `Bạn đã chạm mốc xu tối đa. Hãy chạm vào ghế đối thủ để chi ${v.price} xu hạ 1 mạng của họ!`
              : `You reached the coin cap. Tap a rival’s seat to spend ${v.price} coins and remove 1 life!`,
          }
        : {
            tone: "my-turn",
            title: vi ? "🟢 TỚI LƯỢT BẠN HÀNH ĐỘNG!" : "🟢 IT'S YOUR TURN TO ACT!",
            detail: vi
              ? "Xem bài kín cạnh ghế của bạn rồi chọn nước đi."
              : "Check the cards beside your seat, then choose a move.",
          };
    }
    return {
      tone: "wait",
      title: vi ? `⏳ Đang tới lượt của ${actorName}` : `⏳ ${actorName}'s Turn`,
      detail: vi
        ? `${actorName} đang chọn nước đi… Hãy chú ý: nếu họ xưng Nhân Vật, bạn sẽ được quyền bấm Bắt Bài!`
        : `${actorName} is choosing a move… Get ready to Challenge or Pass if they claim a Character!`,
    };
  }

  if (v.phase === "respond" && v.claim) {
    const rInfo = royal(v.claim.role, l);
    const tgt = v.claim.target ? (vi ? ` nhắm vào ${nameOf(v.claim.target)}` : ` targeting ${nameOf(v.claim.target)}`) : "";
    const waitingNames = v.pending.map((id) => nameOf(id)).join(", ");
    if (isPendingMe) {
      return {
        tone: "alert",
        title: vi
          ? `🚨 ĐẾN LƯỢT BẠN PHẢN HỒI: ${actorName} xưng là ${rInfo.fullLabel}${tgt}!`
          : `🚨 YOUR RESPONSE NEEDED: ${actorName} claims ${rInfo.fullLabel}${tgt}!`,
        detail: vi
          ? `Họ muốn: "${rInfo.hint}". Nghi họ không có lá ${rInfo.label}? Bấm 'Bắt Bài!'. Tin hoặc không muốn mạo hiểm? Bấm 'Cho Qua'.`
          : `Effect: "${rInfo.hint}". Suspect a bluff? Click 'Challenge!'. Otherwise click 'Pass'.`,
      };
    }
    return {
      tone: "wait",
      title: vi ? `🎭 ${actorName} vừa xưng ${rInfo.fullLabel}${tgt}` : `🎭 ${actorName} claimed ${rInfo.fullLabel}${tgt}`,
      detail: vi ? `Đang chờ phản hồi Bắt Bài / Cho Qua từ: ${waitingNames}` : `Waiting for Challenge / Pass from: ${waitingNames}`,
    };
  }

  if (v.phase === "lose") {
    return isPendingMe
      ? {
          tone: "alert",
          title: vi ? "💔 BẠN PHẢI LẬT BỎ 1 LÁ MẠNG!" : "💔 YOU MUST REVEAL 1 LOST LIFE!",
          detail: vi
            ? "Hãy bấm chọn 1 lá bài của bạn trong bài kín rồi bấm nút Xác nhận lật bỏ."
            : "Click 1 of your secret cards in your hand, then confirm revealing it.",
        }
      : {
          tone: "wait",
          title: vi ? `⏳ Chờ ${nameOf(v.pending[0])} chọn 1 lá mạng để lật bỏ…` : `⏳ Waiting for ${nameOf(v.pending[0])} to reveal a lost card…`,
          detail: vi ? "Lá bị lật sẽ công khai trên bàn cho mọi người cùng biết." : "The lost role will be revealed publicly to the table.",
        };
  }

  if (v.phase === "exchange") {
    return isPendingMe
      ? {
          tone: "my-turn",
          title: vi ? "📜 SỨ GIẢ ĐỔI BÀI: Chọn 1 lá trên tay để tráo lá mới!" : "📜 AMBASSADOR SWAP: Pick 1 hand card to replace!",
          detail: vi
            ? "Bấm vào 1 lá trong bài kín rồi xác nhận để cất vào bộ bài và rút lá mới."
            : "Select 1 card in your hand and confirm to draw a replacement.",
        }
      : {
          tone: "wait",
          title: vi ? `⏳ ${actorName} đang dùng Sứ Giả đổi 1 lá bài kín…` : `⏳ ${actorName} is swapping 1 secret card via Ambassador…`,
          detail: vi ? "Bộ bài hữu hạn sẽ xào lại lá họ trả về." : "Their returned card is shuffled back into the finite deck.",
        };
  }

  return isPendingMe
    ? {
        tone: "my-turn",
        title: vi ? "👁️ PHÁN QUAN SOI BÀI ĐỐI THỦ!" : "👁️ INQUISITOR PEEK RESULT!",
        detail: vi
          ? `Bạn vừa soi thấy lá kín của ${nameOf(v.claim?.target)} là ${v.inspected ? royal(v.inspected, l).fullLabel : "?"}. Chọn cho giữ nguyên hay ép đổi lá khác!`
          : `You saw ${nameOf(v.claim?.target)} holds ${v.inspected ? royal(v.inspected, l).fullLabel : "?"}. Choose Keep or Force Swap!`,
      }
    : {
        tone: "wait",
        title: vi ? `⏳ ${actorName} đang dùng Phán Quan soi bài…` : `⏳ ${actorName} is inspecting a card via Inquisitor…`,
        detail: vi ? "Chỉ mình Phán Quan nhìn thấy lá bài được soi." : "Only the Inquisitor sees the inspected role.",
      };
}

export function TurnOrderTracker({view, seats, myPlayerId, locale, history}: TurnOrderTrackerProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const vi = locale === "vi";
  const name = (id?: string | null) => id === myPlayerId ? (vi ? "Bạn" : "You")
    : seats.find(s => s.playerId === id)?.displayName ?? "—";
  const step = describeCurrentStep(view, name, myPlayerId, locale);
  const index = view.players.findIndex(p => p.id === view.actor);
  const order = [...view.players.slice(index), ...view.players.slice(0,index)];
  const next = order.slice(1).find(p => p.lives > 0);
  const mine = view.actor === myPlayerId;
  const title = mine ? (vi ? "Lượt bạn" : "Your turn") :
    vi ? "Lượt " + name(view.actor) : name(view.actor) + "’s turn";
  const guide = vi ? "Thứ tự, kỹ năng và diễn biến" : "Order, roles and history";
  return <>
    <button className="mt-turnbar" onClick={()=>dialog.current?.showModal()} aria-haspopup="dialog" title={guide}>
      <b>♛ #{view.turn}</b>
      <strong aria-live="polite">{title}</strong>
      {next && <span>{vi ? "Kế" : "Next"} › {name(next.id)}</span>}
      <BookOpen size={17} aria-label={guide}/>
    </button>
    <dialog ref={dialog} className="mt-log" aria-label={guide} onClick={e=>{
      if(e.target===dialog.current) dialog.current.close();
    }}>
      <div>
        <button onClick={()=>dialog.current?.close()} aria-label={vi?"Đóng":"Close"}><X/></button>
        <b>{step.title}</b>
        <p>{step.detail}</p>
        <h3>{vi?"Vòng lượt":"Turn order"}</h3>
        {order.map((pl,i)=><span key={pl.id} className={!pl.lives?"out":view.pending.includes(pl.id)?"active":""}>
          {i===0?"♛ ":""}{name(pl.id)} {"♥".repeat(pl.lives)}
          {pl.lost.map(role=>royal(role,locale).emoji).join("")}
        </span>)}
        <h3>{vi?"Bảng tra kỹ năng":"Role guide"}</h3>
        {view.roles.map(id=>{
          const r=royal(id,locale);
          return <p key={id}><b>{r.emoji} {r.fullLabel}</b> · {r.hint}</p>;
        })}
        {!!history.length && <h3>{vi?"Diễn biến gần đây":"Recent moves"}</h3>}
        {history.map((item,i)=><p key={i}>{item}</p>)}
      </div>
    </dialog>
  </>;
}
