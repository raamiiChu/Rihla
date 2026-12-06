/** The call that draws what the preview shows, ready to copy into the shape table. */
const CallSnippet = ({ code }: { code: string }) => (
  <pre className="overflow-x-auto rounded-lg bg-parchment/5 p-4 text-sm text-gold">
    <code>{code}</code>
  </pre>
);

export default CallSnippet;
