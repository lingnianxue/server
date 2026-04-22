const express = require("express")
const cors = require("cors")

const app = express()

app.use(cors())
app.use(express.json())

const API_KEY = "sk-e01a6b9736d24f77bff3c27f6e939ca8"

app.post("/chat", async (req, res) => {

  const { messages } = req.body

  // 关键：设置流式响应头
res.setHeader("Content-Type", "text/event-stream")
res.setHeader("Cache-Control", "no-cache")
res.setHeader("Connection", "keep-alive")
  const response = await fetch("https://api.deepseek.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${API_KEY}`
    },
    body: JSON.stringify({
      model: "deepseek-chat",
      messages,
      stream: true
    })
  })

  const decoder = new TextDecoder("utf-8")

  for await (const chunk of response.body) {

    const text = decoder.decode(chunk)

    const lines = text.split("\n")

    for (const line of lines) {

      if (!line.startsWith("data: ")) continue

      const data = line.replace("data: ", "")

      if (data === "[DONE]") {
        res.end()
        return
      }

      try {

        const json = JSON.parse(data)

        const content = json.choices?.[0]?.delta?.content

        if (content) {
          res.write(content)
        }

      } catch (err) {
        console.log("parse error", err)
      }

    }

  }

})

app.listen(3000, () => {
  console.log("server running http://localhost:3000")
})