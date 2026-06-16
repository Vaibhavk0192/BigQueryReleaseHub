import urllib.request
import xml.etree.ElementTree as ET
import re
import time
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

# In-memory cache for the feed
feed_cache = {
    "data": None,
    "last_fetched": 0
}
CACHE_DURATION = 300  # 5 minutes cache

def clean_html_to_text(html_text):
    if not html_text:
        return ""
    # Replace list items with bullet symbols
    text = re.sub(r'<li[^>]*>', '• ', html_text)
    # Replace links with text (url)
    text = re.sub(r'<a\s+[^>]*href="([^"]+)"[^>]*>(.*?)</a>', r'\2 (\1)', text)
    # Replace block level elements with newlines
    text = re.sub(r'</?(p|div|h3|h4|ul|ol)[^>]*>', '\n', text)
    # Remove all other HTML tags
    text = re.sub(r'<[^>]+>', '', text)
    # Decode basic HTML entities
    text = text.replace('&nbsp;', ' ').replace('&lt;', '<').replace('&gt;', '>').replace('&amp;', '&').replace('&quot;', '"').replace('&#39;', "'")
    # Clean up whitespace
    text = re.sub(r' +', ' ', text)
    text = re.sub(r'\n{3,}', '\n\n', text)
    text = re.sub(r'^\n+|\n+$', '', text)
    return text.strip()

def parse_release_notes(xml_content):
    root = ET.fromstring(xml_content)
    
    # Handle XML Namespaces
    ns = {'atom': 'http://www.w3.org/2005/Atom'}
    
    feed_title = root.find('atom:title', ns)
    feed_title = feed_title.text if feed_title is not None else "BigQuery Release Notes"
    
    feed_updated = root.find('atom:updated', ns)
    feed_updated = feed_updated.text if feed_updated is not None else ""
    
    updates = []
    
    entries = root.findall('atom:entry', ns)
    for entry in entries:
        entry_title = entry.find('atom:title', ns)
        entry_title = entry_title.text if entry_title is not None else ""
        
        entry_id = entry.find('atom:id', ns)
        entry_id = entry_id.text if entry_id is not None else ""
        
        entry_updated = entry.find('atom:updated', ns)
        entry_updated = entry_updated.text if entry_updated is not None else ""
        
        # Link
        link_elem = entry.find('atom:link[@rel="alternate"]', ns)
        if link_elem is None:
            link_elem = entry.find('atom:link', ns)
        entry_link = link_elem.attrib.get('href', '') if link_elem is not None else ""
        
        content_elem = entry.find('atom:content', ns)
        html_content = content_elem.text if content_elem is not None else ""
        
        if not html_content:
            continue
            
        # Parse sub-updates inside the HTML content
        # We split by <h3> tag
        h3_matches = list(re.finditer(r'<h3[^>]*>(.*?)</h3>', html_content, re.IGNORECASE | re.DOTALL))
        
        if h3_matches:
            for i, match in enumerate(h3_matches):
                heading = match.group(1).strip()
                start = match.end()
                end = h3_matches[i+1].start() if i+1 < len(h3_matches) else len(html_content)
                body_html = html_content[start:end].strip()
                
                # Check for nested h4/headings inside body_html and clean
                body_text = clean_html_to_text(body_html)
                
                updates.append({
                    "id": f"{entry_id}_{i}",
                    "entry_id": entry_id,
                    "entry_title": entry_title,
                    "entry_link": entry_link,
                    "date": entry_updated[:10] if entry_updated else entry_title,
                    "updated_time": entry_updated,
                    "type": heading,
                    "content_html": body_html,
                    "content_text": body_text
                })
        else:
            # No <h3> tags found, treat the whole content as a single update
            body_text = clean_html_to_text(html_content)
            updates.append({
                "id": f"{entry_id}_0",
                "entry_id": entry_id,
                "entry_title": entry_title,
                "entry_link": entry_link,
                "date": entry_updated[:10] if entry_updated else entry_title,
                "updated_time": entry_updated,
                "type": "General",
                "content_html": html_content,
                "content_text": body_text
            })
            
    return {
        "feed_title": feed_title,
        "feed_updated": feed_updated,
        "updates": updates
    }

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    force_refresh = request.args.get('force', 'false').lower() == 'true'
    current_time = time.time()
    
    # Check cache first unless forced
    if not force_refresh and feed_cache["data"] and (current_time - feed_cache["last_fetched"] < CACHE_DURATION):
        return jsonify({
            **feed_cache["data"],
            "cached": True,
            "cache_age_seconds": int(current_time - feed_cache["last_fetched"])
        })
        
    try:
        # Fetch the feed
        req = urllib.request.Request(
            FEED_URL, 
            headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AntigravityFeedReader/1.0'}
        )
        with urllib.request.urlopen(req, timeout=10) as response:
            xml_data = response.read()
            
        parsed_data = parse_release_notes(xml_data.decode('utf-8', errors='ignore'))
        
        # Update cache
        feed_cache["data"] = parsed_data
        feed_cache["last_fetched"] = current_time
        
        return jsonify({
            **parsed_data,
            "cached": False
        })
    except Exception as e:
        # If fetch fails but we have cached data, return the cache with an error note
        if feed_cache["data"]:
            return jsonify({
                **feed_cache["data"],
                "cached": True,
                "warning": f"Failed to fetch live feed: {str(e)}. Displaying cached data."
            })
        return jsonify({
            "error": "Failed to fetch release notes feed",
            "details": str(e)
        }), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
