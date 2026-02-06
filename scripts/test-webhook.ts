const port = Number(process.env.PORT || 3000);
const url = `http://localhost:${port}/webhook`;

const payload = {
  entry: [
    {
      changes: [
        {
          value: {
            messages: [
              {
                from: "51999999999",
                text: { body: "Hola, tienes polos oversize?" }
              }
            ]
          }
        }
      ]
    }
  ]
};

const run = async () => {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  const text = await res.text();
  console.log(`status=${res.status}`);
  console.log(text || "(no body)");
};

run().catch((error) => {
  console.error("test-webhook error", error);
  process.exit(1);
});
