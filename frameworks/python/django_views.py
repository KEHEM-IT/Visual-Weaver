"""
WeaveEditor with Django — copy into your Django project.
Static: copy dist/weave-editor.css + dist/weave-editor.umd.js into static/
Template: use the snippet in templates/post_form.html below.

Settings: add 'django.contrib.staticfiles' (already default).
"""
from django.shortcuts import render

def post_form(request):
    """Render form with WeaveEditor. POST saves to model."""
    if request.method == 'POST':
        content = request.POST.get('content', '')
        # TODO: Post.objects.create(content=content)
        return render(request, 'post_form.html', {'saved': content})
    return render(request, 'post_form.html')

# --- templates/post_form.html ---
TEMPLATE_SNIPPET = """
{% load static %}
<!doctype html>
<html><head>
  <link rel="stylesheet" href="{% static 'weave-editor.css' %}">
</head><body>
  <form method="post">{% csrf_token %}
    <div id="editor"></div>
    <input type="hidden" name="content" id="content">
    <button type="submit">Save</button>
  </form>
  <script src="{% static 'weave-editor.umd.js' %}"></script>
  <script>
    const editor = new WeaveEditor('#editor', {
      height: 320,
      placeholder: 'Write something…',
      mode: 'both',
      onChange: (html) => { document.getElementById('content').value = html; }
    });
  </script>
</body></html>
"""
