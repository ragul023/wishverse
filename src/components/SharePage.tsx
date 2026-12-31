import { useRef, useState, useEffect } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Check, Link2, MessageCircle, QrCode, Share2, X } from "lucide-react";
import { mockMode } from "../api";
import { pagePath } from "../app/loaders";
import shell from "../app/Shell.module.css";
import css from "./SharePage.module.css";

export default function usePageSharing(username: string, name: string, mine: boolean) {
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState("");
  const url = new URL(pagePath(username), window.location.origin).href;
  const text = mine
    ? "Send me a New Year wish on WishVerse!"
    : `Send ${name} a New Year wish on WishVerse!`;
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`;
  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(""), 3800);
    return () => window.clearTimeout(timer);
  }, [feedback]);
  function showQR() {
    dialog.current?.showModal();
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setFeedback("Link copied");
    } catch {
      if (!dialog.current?.open) showQR();
      field.current?.focus();
      field.current?.select();
      setFeedback("Select and copy the link above.");
    }
  }
  async function share() {
    if (!navigator.share) {
      showQR();
      return;
    }
    try {
      await navigator.share({ title: "WishVerse · New Year 2027", text, url });
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      showQR();
    }
  }
  const copied = feedback === "Link copied";
  const tools = (
    <>
      <div className={css.tools} role="group" aria-label="Share wish page">
        <button onClick={copy}>
          {copied ? <Check /> : <Link2 />}
          {copied ? "Copied" : "Copy link"}
        </button>
        <button onClick={showQR}>
          <QrCode />
          QR code
        </button>
        <button onClick={share}>
          <Share2 />
          Share
        </button>
      </div>
      <span className="sr-only" role="status">
        {feedback}
      </span>
      <dialog
        className={`${shell.dialog} ${css.dialog}`}
        ref={dialog}
        aria-labelledby="share-title"
        onClose={() => setFeedback("")}
      >
        <button
          className={shell.icon}
          aria-label="Close sharing"
          onClick={() => dialog.current?.close()}
        >
          <X size={19} />
        </button>
        <h2 id="share-title">{mine ? "Invite friends" : "Share this page"}</h2>
        <p>Scan to visit @{username}</p>
        <QRCodeSVG
          className={css.code}
          value={url}
          title={`QR code for @${username}`}
          size={208}
          level="M"
          fgColor="#102A43"
          marginSize={4}
        />
        <div className={css.copy}>
          <input
            ref={field}
            aria-label="Page link"
            readOnly
            value={url}
            onFocus={(e) => e.target.select()}
          />
          <button aria-label="Copy page link" onClick={copy}>
            {copied ? <Check /> : <Link2 />}
          </button>
        </div>
        <p role="status">{feedback}</p>
        <a className={shell.cta} href={whatsapp} target="_blank" rel="noopener noreferrer">
          <MessageCircle size={20} />
          Share on WhatsApp
        </a>
        {mockMode && (
          <p className={css.note}>
            Demo mode: personal links work in this browser while the original tab stays open.
            Sharing across devices needs the connected API.
          </p>
        )}
      </dialog>
    </>
  );
  return { tools, share };
}
