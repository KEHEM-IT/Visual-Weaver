"""
VisualWeaver with Flask — copy into your Flask project.
Requires: pip install flask
Static files: copy dist/visual-weaver.css + dist/visual-weaver.umd.js into static/
Templates: copy templates/visual_weaver.html or use the render helper below.

Run: python flask_app.py  →  http://localhost:5000
"""
from markupsafe import escape
from flask import Flask, render_template_string, request, jsonify, url_for

app = Flask(__name__)

EDITOR_TEMPLATE = """
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Visual Weaver — Flask</title>
  <link rel="stylesheet" href="{{ url_for('static', filename='visual-weaver.css') }}">
  <style>body{font-family:system-ui,sans-serif;max-width:860px;margin:40px auto;padding:0 20px}</style>
</head>
<body>
  <h1>Visual Weaver (Flask)</h1>
  <form method="post" action="/save">
    <div id="editor"></div>
    <input type="hidden" name="content" id="content">
    <p><button type="submit">Save</button></p>
  </form>
  <pre id="output" style="background:#f6f8fa;padding:12px;border-radius:8px;overflow:auto"></pre>
  <script src="{{ url_for('static', filename='visual-weaver.umd.js') }}"></script>
  <script>
    const editor = new VisualWeaver('#editor', {
      height: 320,
      placeholder: 'Write something…',
      mode: 'both',
      onChange: (html) => { document.getElementById('content').value = html; }
    });
  </script>
</body>
</html>
"""

@app.route('/')
def index():
    return render_template_string(EDITOR_TEMPLATE)

@app.route('/save', methods=['POST'])
def save():
    content = request.form.get('content', '')
    # TODO: save to DB. Example with sqlite:
    # db.execute("INSERT INTO posts (content) VALUES (?)", (content,))
    return f"<h2>Saved!</h2><pre>{escape(content)}</pre><a href='/'>Back</a>"

if __name__ == '__main__':
    app.run(port=5000)
