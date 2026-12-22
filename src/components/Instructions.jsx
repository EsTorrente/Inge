export default function Instructions({ text }) {
  return <p className="hint" role="status" key={text}>{text}</p>;
}
