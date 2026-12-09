"""
VisualWeaver with Django — copy into your Django project.
Static: copy dist/visual-weaver.css + dist/visual-weaver.umd.js into static/
Template: use the snippet in templates/post_form.html below.

Settings: add 'django.contrib.staticfiles' (already default).
"""
from django.shortcuts import render

def post_form(request):
    """Render form with VisualWeaver. POST saves to model."""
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
  <link rel="stylesheet" href="{% static 'visual-weaver.css' %}">
</head><body>
  <form method="post">{% csrf_token %}
    <div id="editor"></div>
    <input type="hidden" name="content" id="content">
    <button type="submit">Save</button>
  </form>
  <script src="{% static 'visual-weaver.umd.js' %}"></script>
  <script>
    const editor = new VisualWeaver('#editor', {
      height: 320,
      placeholder: 'Write something…',
      mode: 'both',
      onChange: (html) => { document.getElementById('content').value = html; }
    });
  </script>
</body></html>
"""
