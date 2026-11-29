import os

def rebuild():
    # Read front matter from report/main.tex up to Chapter 1
    with open('report/main.tex', 'r', encoding='utf-8') as f:
        main_content = f.read()

    # Find where Chapter 1 starts
    split_marker = '% === BEGIN INPUT chapters/ch1_intro ==='
    if split_marker not in main_content:
        print('Split marker not found!')
        return
    
    front_matter = main_content.split(split_marker)[0]

    # Read each chapter
    chapters = [
        'ch1_intro.tex',
        'ch2_literature.tex',
        'ch3_requirements.tex',
        'ch4_methodology.tex',
        'ch5_implementation.tex',
        'ch6_results.tex',
        'ch7_deployment.tex',
        'ch8_conclusion.tex',
        'bibliography.tex'
    ]

    assembled_body = ""
    for ch in chapters:
        c_name = ch.replace('.tex', '')
        ch_path = os.path.join('report/chapters', ch)
        with open(ch_path, 'r', encoding='utf-8') as f:
            c_text = f.read().strip()
        
        assembled_body += f"\n% === BEGIN INPUT chapters/{c_name} ===\n"
        assembled_body += c_text + "\n"
        assembled_body += f"% === END INPUT chapters/{c_name} ===\n\n"

    full_tex = front_matter.strip() + "\n\n" + assembled_body + "\n\\end{document}\n"

    with open('report/main.tex', 'w', encoding='utf-8') as f:
        f.write(full_tex)
    
    with open('report/UrbanGen_AI_Complete_Report.tex', 'w', encoding='utf-8') as f:
        f.write(full_tex)
    
    print(f'Successfully rebuilt main.tex ({len(full_tex)} chars, {len(full_tex.splitlines())} lines)')

if __name__ == '__main__':
    rebuild()
