<div dir="rtl">

# visual-editor: כמו אלמנטור בתוך קלוד

סקיל ל-Claude Code שפותח עמוד HTML בעורך ויזואלי. לוחצים על טקסט ומשנים, גוררים אלמנטים, מחליפים תמונה וצבע, ושומרים ישר לקובץ.

![העורך הוויזואלי](assets/screenshot.jpg)

## התקנה

צריך Node.js 18 ומעלה. מריצים בטרמינל:

```
claude plugin install visual-editor --marketplace Inbartul/visual-editor-skill
```

אפשר גם להעתיק את התיקייה `skills/visual-editor` אל `~/.claude/skills`. אחר כך פותחים את Claude Code מחדש.

## שימוש

כותבים לקלוד: **תפתח לי את האתר בעורך הוויזואלי**.

- **משנים סדר:** גוררים אלמנט, וקו אדום מראה לאן הוא ייכנס.
- **מזיזים חופשי:** גוררים לכל מקום. ההזזה לא עוברת מהמחשב לטלפון.
- **טקסט, קישור, צבע, גודל, רווחים ותמונה:** משנים בלוח שבצד.
- **טלפון:** שינויי עיצוב בתצוגת הטלפון חלים רק שם.

שום דבר לא נכתב לקובץ עד שלוחצים "שמירה". לפני כל שמירה הגרסה הקודמת נשמרת בתיקייה `visual-editor-backups`, ליד תיקיית האתר.

## מגבלות

- קובצי HTML רגילים בלבד. לא React, ולא עמוד שכבר נמצא בתוך וורדפרס.
- שינוי סדר עובד בין אלמנטים שנמצאים באותה קופסה.
- אלמנט שנוצר ב-JavaScript לא ניתן לבחירה.

## פרטיות

העורך רץ על המחשב שלכם בלבד (127.0.0.1), בלי חבילות להתקנה, ולא שולח מידע החוצה. הסקריפטים של העמוד עצמו רצים כרגיל, ולכן פותחים בו רק עמודים שאתם סומכים עליהם.

הפרויקט אינו קשור ל-Elementor או ל-Anthropic.

</div>

---

## English

A Claude Code skill that opens a plain HTML page in a local visual editor. Click text to change it, drag elements to reorder or move them, change colors, sizes and images, and save straight to the file. It has separate desktop and phone styling, undo, and a backup before every save. The interface is in Hebrew and it supports right-to-left pages.

Needs Node.js 18 or later and has no dependencies. Install with the command above, then ask Claude to "open the visual editor".

It edits static HTML only, not React or live WordPress pages. Not affiliated with Elementor or Anthropic.

Run the tests with `node test/test.mjs`. MIT license.
