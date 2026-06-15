export const MARKDOWN_SHOWCASE = `---
title: Markdown Feature Showcase
author: Test User
date: 2026-06-14
tags:
  - markdown
  - testing
  - showcase
---

# Markdown Feature Showcase

This file contains a large collection of Markdown features used across CommonMark, GitHub Flavored Markdown (GFM), Obsidian, MkDocs, Docusaurus, Pandoc, and other editors.

---

## Table of Contents

- [Headings](#headings)
- [Text Formatting](#text-formatting)
- [Lists](#lists)
- [Links](#links)
- [Images](#images)
- [Blockquotes](#blockquotes)
- [Code](#code)
- [Tables](#tables)
- [Task Lists](#task-lists)
- [Footnotes](#footnotes)
- [Definition Lists](#definition-lists)
- [Math](#math)
- [HTML](#html)
- [Mermaid](#mermaid)
- [Emoji](#emoji)
- [Callouts](#callouts)
- [Escaping](#escaping)
- [Horizontal Rules](#horizontal-rules)

---

# Headings

# H1
## H2
### H3
#### H4
##### H5
###### H6

---

# Text Formatting

Plain text

*Italic*

_Italic_

**Bold**

__Bold__

***Bold Italic***

~~Strikethrough~~

==Highlighted text==

\`Inline code\`

Subscript: H~2~O

Superscript: X^2^

Keyboard shortcut: <kbd>Ctrl</kbd> + <kbd>S</kbd>

---

# Lists

## Unordered

- Item 1
- Item 2
  - Nested
    - Deeply Nested

* Alternative Bullet

+ Another Bullet

## Ordered

1. First
2. Second
3. Third

### Mixed

1. Parent
   - Child
   - Child
2. Parent

---

# Links

Inline link:

[OpenAI](https://openai.com)

Reference link:

[Reference Example][ref1]

[ref1]: https://example.com

Automatic URL:

https://example.org

Email:

<test@example.com>

Anchor:

[Jump to Tables](#tables)

---

# Images

![Placeholder Image](https://via.placeholder.com/300)

Image with title:

![Alt Text](https://via.placeholder.com/150 "Image Title")

---

# Blockquotes

> Single level quote

>> Nested quote

>>> Triple nested quote

> ### Quote Heading
>
> - List inside quote
> - Another item
>
> \`Code inside quote\`

---

# Code

Inline:

\`const x = 123;\`

## Fenced Code

\`\`\`js
function hello() {
    console.log("Hello World");
}
\`\`\`

\`\`\`python
def hello():
    print("Hello World")
\`\`\`

\`\`\`bash
npm install
npm run build
\`\`\`

\`\`\`json
{
  "name": "example",
  "version": "1.0.0"
}
\`\`\`

\`\`\`yaml
name: Test
version: 1
\`\`\`

\`\`\`xml
<root>
    <child>Hello</child>
</root>
\`\`\`

\`\`\`sql
SELECT * FROM users;
\`\`\`

\`\`\`diff
+ Added line
- Removed line
\`\`\`

---

# Tables

| Name | Age | City |
|------|-----|------|
| Alice | 25 | Berlin |
| Bob | 30 | London |
| Carol | 28 | Paris |

Alignment:

| Left | Center | Right |
|:------|:------:|------:|
| A | B | C |
| 1 | 2 | 3 |

---

# Task Lists

- [x] Completed
- [ ] Pending
- [ ] Another task

Nested:

- [x] Parent
  - [x] Child
  - [ ] Child

---

# Footnotes

Footnote example.[^1]

Another footnote.[^longnote]

[^1]: Simple footnote.

[^longnote]:
    Multi-line footnote.

    With multiple paragraphs.

---

# Definition Lists

Markdown
: Lightweight markup language

HTML
: HyperText Markup Language

CSS
: Cascading Style Sheets

---

# Math

Inline math:

$E = mc^2$

Block math:

$$
\\int_0^\\infty e^{-x} dx = 1
$$

Matrix:

$$
\\begin{bmatrix}
1 & 2 \\\\
3 & 4
\\end{bmatrix}
$$

---

# HTML

<div style="border:1px solid black;padding:10px;">
HTML block content
</div>

<details>
<summary>Expandable Section</summary>

Hidden content.

</details>

<mark>Highlighted via HTML</mark>

<sup>Superscript</sup>

<sub>Subscript</sub>

---

# Mermaid

\`\`\`mermaid
flowchart TD
    A[Start] --> B[Process]
    B --> C[End]
\`\`\`

\`\`\`mermaid
sequenceDiagram
    Alice->>Bob: Hello
    Bob->>Alice: Hi
\`\`\`

---

# Emoji

😀 😎 🚀 🎉 ❤️

GitHub style:

:smile:
:rocket:
:heart:

---

# Callouts

> [!NOTE]
> Note callout

> [!TIP]
> Tip callout

> [!WARNING]
> Warning callout

> [!IMPORTANT]
> Important callout

> [!CAUTION]
> Caution callout

---

# Escaping

\\*Not italic\\*

\\# Not a heading

\\\`Not code\\\`

\\[Not a link\\]

---

# Horizontal Rules

---

***

___

---

# Nested Content Stress Test

1. Item
   > Quote
   >
   > \`\`\`js
   > console.log("nested");
   > \`\`\`
   >
   > - Nested List
   > - Nested Item

---

# Raw HTML Table

<table>
<tr>
<th>Name</th>
<th>Value</th>
</tr>
<tr>
<td>One</td>
<td>1</td>
</tr>
</table>

---

# Special Characters

© ™ ® § ¶ • ° ± × ÷

Greek:

α β γ δ ε θ λ π σ Ω

Math:

∞ ≠ ≤ ≥ ∑ ∫ ∂ √

---

# End

If your Markdown editor renders everything above correctly, it supports a very large portion of the modern Markdown ecosystem.`;
