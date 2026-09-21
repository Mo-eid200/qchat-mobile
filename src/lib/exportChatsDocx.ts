import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

export type ExportMessage = { role: "user" | "assistant"; text: string };
export type ExportSession = { title: string; messages: ExportMessage[] };

// 🔧 API الجديدة بتاعة expo-file-system (v57+) مبنية على Classes
// (File/Directory/Paths) بدل الدوال القديمة. write() بتاخد encoding:
// 'base64' مباشرة، فمش محتاجين نفك التشفير يدوي.
export async function shareChatsAsDocx(fileName: string, sessions: ExportSession[]) {
  const children: Paragraph[] = [];

  sessions.forEach((session, i) => {
    children.push(new Paragraph({ text: session.title, heading: HeadingLevel.HEADING_1 }));

    session.messages.forEach((m) => {
      children.push(
        new Paragraph({
          spacing: { after: 160 },
          children: [
            new TextRun({ text: m.role === "user" ? "You: " : "QChat: ", bold: true }),
            new TextRun({ text: m.text }),
          ],
        })
      );
    });

    if (i < sessions.length - 1) {
      children.push(new Paragraph({ text: "" }));
    }
  });

  const doc = new Document({ sections: [{ children }] });
  const base64 = await Packer.toBase64String(doc);

  const file = new File(Paths.cache, `${fileName}.docx`);
  if (file.exists) file.delete();
  file.create();
  file.write(base64, { encoding: "base64" });

  const available = await Sharing.isAvailableAsync();
  if (available) {
    await Sharing.shareAsync(file.uri, {
      mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      dialogTitle: fileName,
    });
  }
}
