import os
import re
import glob

app_dir = r'c:\glided matrix\Justhome\admin panel site frontend\RapidHelp-Admin\src\app\modules'

html_files = glob.glob(os.path.join(app_dir, '**', '*.html'), recursive=True)

for html_file in html_files:
    with open(html_file, 'r', encoding='utf-8') as f:
        html_content = f.read()
        
    if '<app-data-table' in html_content:
        # Check if already modified
        if '[sortActive]' not in html_content:
            # Inject properties
            html_content = html_content.replace('<app-data-table', '<app-data-table\n        [sortActive]="sortColumn()"\n        [sortDirection]="sortDirection()"\n        (sortChange)="onSortChange($event)"')
            with open(html_file, 'w', encoding='utf-8') as f:
                f.write(html_content)
            print(f"Modified HTML: {html_file}")
            
        # Find corresponding TS file
        ts_file = html_file.replace('.html', '.ts')
        if os.path.exists(ts_file):
            with open(ts_file, 'r', encoding='utf-8') as f:
                ts_content = f.read()
                
            if 'sortColumn = signal<string>' not in ts_content:
                # Add signals
                ts_content = re.sub(r'(pageNumber = signal<number>\(1\);|pageSize = signal<number>\(10\);|searchQuery = signal\(''''\);)', r'\1\n  sortColumn = signal<string>('''');\n  sortDirection = signal<string>('''');', ts_content, count=1)
                
                # If the above replacement didn't work, inject after totalCount
                if 'sortColumn = signal<string>' not in ts_content:
                     ts_content = re.sub(r'(totalCount = signal<number>\(0\);)', r'\1\n  sortColumn = signal<string>('''');\n  sortDirection = signal<string>('''');', ts_content, count=1)
                
                # Find the load function name
                load_fn_match = re.search(r'onPageChange.*?this\.(load\w+)\(', ts_content, re.DOTALL)
                if not load_fn_match:
                    load_fn_match = re.search(r'onSearch.*?this\.(load\w+)\(', ts_content, re.DOTALL)
                    
                load_fn = load_fn_match.group(1) if load_fn_match else 'loadData'
                
                # We need to see what arguments the load function takes
                # Usually it takes pageNumber, pageSize, search
                # Look at how it is called in onSearch
                call_match = re.search(r'onSearch.*?(this\.' + load_fn + r'\([^)]*\))', ts_content, re.DOTALL)
                load_call = call_match.group(1) if call_match else f'this.{load_fn}()'
                
                # Add onSortChange method
                sort_method = f'''
  onSortChange(event: {{ active: string; direction: string }}) {{
    this.sortColumn.set(event.active);
    this.sortDirection.set(event.direction);
    this.pageNumber.set(1);
    {load_call};
  }}
'''
                # Insert method before onPageChange
                ts_content = re.sub(r'(onPageChange\()', sort_method + r'\n  \1', ts_content, count=1)
                
                # Now, modify the load function to include sort
                # Look for builder.withPage(...) or similar
                if 'builder' in ts_content and 'QueryBuilder' in ts_content:
                    ts_content = re.sub(r'(\.withPage\([^)]+\))', r'\1\n      .withSort(this.sortColumn(), this.sortDirection() as any)', ts_content, count=1)
                else:
                    # Look for query object construction
                    if 'const query: any = {' in ts_content:
                        ts_content = re.sub(r'(const query: any = \{.*?pageSize: this\.pageSize\(\),\n      \};)', r'\1\n      if (this.sortColumn()) {\n        query.sortColumn = this.sortColumn();\n        query.sortOrder = this.sortDirection();\n      }', ts_content, flags=re.DOTALL, count=1)
                    elif 'let query =' in ts_content:
                        ts_content = re.sub(r'(let query = \?pageNumber=\$\{.*?pageSize=\$\{.*?\};)', r'\1\n      if (this.sortColumn()) {\n        query += &sortColumn=&sortOrder=;\n      }', ts_content, flags=re.DOTALL, count=1)
                
                with open(ts_file, 'w', encoding='utf-8') as f:
                    f.write(ts_content)
                print(f"Modified TS: {ts_file}")

