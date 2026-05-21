import { useState } from "react";

const COLORS = ["#FFE566", "#FF8FA3", "#A8E6CF", "#B8C9FF", "#FFB347", "#D4B8FF"];

export default function MemoApp() {
  const [memos, setMemos] = useState([
    { id: 1, text: "첫 번째 메모를 작성해봐! ✨", color: "#FFE566", date: "2026.05.21" },
  ]);
  const [input, setInput] = useState("");
  const [selectedColor, setSelectedColor] = useState(COLORS[0]);
  const [deleteId, setDeleteId] = useState(null);

  const today = new Date().toLocaleDateString("ko-KR", {
    year: "numeric", month: "2-digit", day: "2-digit"
  }).replace(/\. /g, ".").slice(0, -1);

  const addMemo = () => {
    if (!input.trim()) return;
    setMemos([{ id: Date.now(), text: input.trim(), color: selectedColor, date: today }, ...memos]);
    setInput("");
  };

  const deleteMemo = (id) => {
    setMemos(memos.filter((m) => m.id !== id));
    setDeleteId(null);
  };

  const styles = {
    root: { minHeight: "100vh", background: "linear-gradient(135deg, #f5f7fa 0%, #e8ecf1 100%)", padding: "20px", fontFamily: "'Segoe UI', sans-serif" },
    container: { maxWidth: 720, margin: "0 auto" },
    header: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 },
    title: { margin: 0, fontSize: 28, fontWeight: 800, color: "#1a1a1a" },
    subtitle: { margin: 0, fontSize: 13, color: "#888" },
    inputCard: { background: "#fff", borderRadius: 20, padding: 20, marginBottom: 24, boxShadow: "0 4px 20px rgba(0,0,0,0.08)" },
    colorRow: { display: "flex", gap: 10, marginBottom: 12 },
    colorDot: { width: 24, height: 24, borderRadius: "50%", border: "none", cursor: "pointer", transition: "all 0.2s" },
    textarea: { width: "100%", border: "1.5px solid #e0e0e0", borderRadius: 12, padding: "12px", fontSize: 15, resize: "none", outline: "none", boxSizing: "border-box", fontFamily: "inherit" },
    addBtn: { marginTop: 10, width: "100%", background: "#1a1a1a", color: "#fff", border: "none", borderRadius: 12, padding: "13px", fontSize: 15, fontWeight: 700, cursor: "pointer" },
    grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 16 },
    memoCard: { borderRadius: 16, padding: "20px 16px 14px", position: "relative", boxShadow: "0 3px 12px rgba(0,0,0,0.10)", minHeight: 140, display: "flex", flexDirection: "column" },
    pin: { position: "absolute", top: -8, left: "50%", transform: "translateX(-50%)", width: 14, height: 14, borderRadius: "50%", background: "#1a1a1a" },
    memoText: { margin: 0, fontSize: 14, color: "#1a1a1a", lineHeight: 1.65, flex: 1, paddingTop: 6, wordBreak: "break-word" },
    memoFooter: { display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 12, borderTop: "1px solid rgba(0,0,0,0.08)", paddingTop: 10 },
    memoDate: { fontSize: 11, color: "rgba(0,0,0,0.45)" },
    deleteBtn: { background: "none", border: "none", cursor: "pointer", fontSize: 16, padding: "2px 4px" },
    count: { background: "#1a1a1a", color: "#fff", borderRadius: 12, padding: "6px 14px", fontSize: 13, fontWeight: 700 },
    empty: { textAlign: "center", padding: "60px 0", color: "#aaa" },
  };

  return (
    <div style={styles.root}>
      <div style={styles.container}>
        <div style={styles.header}>
          <div>
            <h1 style={styles.title}>📌 MEMO</h1>
            <p style={styles.subtitle}>나만의 메모 공간</p>
          </div>
          <div style={styles.count}>{memos.length}개</div>
        </div>

        <div style={styles.inputCard}>
          <div style={styles.colorRow}>
            {COLORS.map((c) => (
              <button key={c} onClick={() => setSelectedColor(c)} style={{ ...styles.colorDot, background: c, transform: selectedColor === c ? "scale(1.35)" : "scale(1)", boxShadow: selectedColor === c ? "0 0 0 2px #222" : "none" }} />
            ))}
          </div>
          <textarea value={input} onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); addMemo(); } }}
            placeholder="메모를 입력해봐... (Enter로 저장)" style={styles.textarea} rows={3} />
          <button onClick={addMemo} disabled={!input.trim()} style={{ ...styles.addBtn, opacity: input.trim() ? 1 : 0.4 }}>
            + 메모 추가
          </button>
        </div>

        {memos.length === 0 ? (
          <div style={styles.empty}><span style={{ fontSize: 48 }}>🗒️</span><p>아직 메모가 없어.<br/>첫 메모를 작성해봐!</p></div>
        ) : (
          <div style={styles.grid}>
            {memos.map((memo) => (
              <div key={memo.id} style={{ ...styles.memoCard, background: memo.color }}>
                <div style={styles.pin} />
                <p style={styles.memoText}>{memo.text}</p>
                <div style={styles.memoFooter}>
                  <span style={styles.memoDate}>{memo.date}</span>
                  {deleteId === memo.id ? (
                    <span>
                      <button onClick={() => deleteMemo(memo.id)} style={{ background: "#ff4d4d", color: "#fff", border: "none", borderRadius: 6, padding: "3px 8px", fontSize: 11, cursor: "pointer", marginRight: 4 }}>삭제</button>
                      <button onClick={() => setDeleteId(null)} style={{ background: "#ddd", border: "none", borderRadius: 6, padding: "3px 8px", fontSize: 11, cursor: "pointer" }}>취소</button>
                    </span>
                  ) : (
                    <button onClick={() => setDeleteId(memo.id)} style={styles.deleteBtn}>🗑</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
