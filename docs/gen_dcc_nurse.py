# -*- coding: utf-8 -*-
"""DCC draw.io (style 'Action / Controller / Blade', colonnes alignees)
   for the use case 'Infirmier - Ajouter un patient'."""
from xml.sax.saxutils import escape

cells = []
def esc(s): return escape(s) if s is not None else None

def add_vertex(id_, value, style, parent, x, y, w, h):
    v = f' value="{esc(value)}"' if value is not None else ''
    cells.append(f'<mxCell id="{id_}"{v} style="{style}" parent="{parent}" vertex="1">'
                 f'<mxGeometry x="{x}" y="{y}" width="{w}" height="{h}" as="geometry"/></mxCell>')

def add_edge(id_, value, style, src, tgt, points=None):
    v = f' value="{esc(value)}"' if value else ''
    pts = ''
    if points:
        inner = ''.join(f'<mxPoint x="{px}" y="{py}"/>' for px, py in points)
        pts = f'<Array as="points">{inner}</Array>'
    cells.append(f'<mxCell id="{id_}"{v} style="{style}" parent="1" edge="1" '
                 f'source="{src}" target="{tgt}"><mxGeometry relative="1" as="geometry">{pts}'
                 f'</mxGeometry></mxCell>')

COLORS = {
    'facade':     ('#f5f5f5', '#666666'),
    'action':     ('#f8cecc', '#b85450'),
    'controller': ('#d5e8d4', '#82b366'),
    'entity':     ('#dae8fc', '#6c8ebf'),
    'view':       ('#fff2cc', '#d6b656'),
}

def class_box(id_, stereotype, name, members, kind, x, y, w, center_attrs=False):
    fill, stroke = COLORS[kind]
    header = 44 if stereotype else 28
    yo = header; body = 0
    align = 'center' if center_attrs else 'left'
    sl = 6 if not center_attrs else 0
    for m in members:
        if m == '--':
            add_vertex(f'{id_}_s{yo}', '',
                f'line;strokeWidth=1;fillColor=none;align=left;verticalAlign=middle;'
                f'spacingTop=-1;spacingLeft=3;spacingRight=3;rotatable=0;labelPosition=right;'
                f'points=[];portConstraint=eastwest;strokeColor={stroke};', id_, 0, yo, w, 8)
            yo += 8; body += 8
        else:
            add_vertex(f'{id_}_r{yo}', m,
                f'text;align={align};verticalAlign=middle;spacingLeft={sl};spacingRight=4;'
                'overflow=hidden;rotatable=0;points=[[0,0.5],[1,0.5]];'
                'portConstraint=eastwest;strokeColor=none;fillColor=none;fontSize=11;', id_, 0, yo, w, 18)
            yo += 18; body += 18
    total = header + body + 6
    label = f'<<{stereotype}>>\n{name}' if stereotype else name
    add_vertex(id_, label,
        f'swimlane;fontStyle=1;align=center;verticalAlign=top;childLayout=stackLayout;'
        f'horizontal=1;startSize={header};horizontalStack=0;resizeParent=1;resizeParentMax=0;'
        f'resizeLast=0;collapsible=0;marginBottom=0;swimlaneFillColor={fill};fillColor={fill};'
        f'strokeColor={stroke};fontSize=12;', '1', x, y, w, total)

def layer(id_, title, x, y, w, h, valign='top'):
    add_vertex(id_, title,
        f'rounded=0;dashed=1;dashPattern=8 4;fillColor=none;strokeColor=#666666;'
        f'verticalAlign={valign};align=left;fontStyle=1;fontSize=14;spacingLeft=10;spacingTop=6;'
        f'spacingBottom=6;fontColor=#333333;', '1', x, y, w, h)

# ============ BANDS ============
layer('Lfac', '', 40, 30, 1820, 150)
layer('Lapp', 'Logique Applicative', 40, 200, 1320, 340)
layer('Lctrl', '', 1400, 200, 460, 340)
layer('Lmet', 'Logique Metier', 40, 570, 1320, 760)
layer('Lpres', 'Presentation', 1400, 570, 460, 760, 'bottom')

# ============ TOP FACADE ============
class_box('ApiService', '', 'ApiService',
    ['+ post(url, FormData): Response', '+ get(url): Promise'], 'facade', 70, 60, 1120)
class_box('Backend', '', 'Backend / ActionForm',
    ['+ handle(route): Response'], 'facade', 1480, 60, 340)

# ============ ACTIONS (aligned columns: centers 190, 510, 830, 1160) ============
class_box('A1', 'Action', 'createPatient', ['+ execute(): void'], 'action', 90, 300, 200)
class_box('A2', 'Action', 'assignBed',     ['+ execute(): void'], 'action', 410, 300, 200)
class_box('A3', 'Action', 'assignNurse',   ['+ execute(): void'], 'action', 730, 300, 200)
class_box('A4', 'Action', 'notifyAssignment', ['+ execute(): void'], 'action', 1050, 300, 220)

# ============ CONTROLLER ============
class_box('PatientController', 'Controller', 'PatientController',
    ['+ createPatient()', '+ getPatientMetadata()', '+ assignBedToPatient()',
     '+ syncNurseAssignments()', '+ emitNotifications()'], 'controller', 1480, 260, 340)

# ============ ENTITIES (centers 190, 510, 830, 1160) ============
class_box('Patient', '', 'Patient',
    ['- firstName', '- lastName', '- dateOfBirth', '- gender', '- status',
     'creer()', 'affecterLit()'], 'entity', 75, 630, 230)
class_box('Lit', '', 'Lit',
    ['- bedNumber', '- status', 'assignerPatient()', 'liberer()'], 'entity', 395, 630, 230)
class_box('Infirmier', '', 'Infirmier',
    ['- firstName', '- lastName', '- shift', 'ajouterPatient()', 'prendreEnCharge()'],
    'entity', 715, 630, 230)
class_box('Notification', '', 'Notification',
    ['- type', '- message', '- isRead', 'marquerLu()'], 'entity', 1035, 630, 250)

# ============ VIEW (Presentation) ============
class_box('PatientsPage', 'View', 'PatientsPage',
    ['image: file', 'firstName: string', 'lastName: string', 'dateOfBirth: date',
     'gender: string', 'bloodType: string', 'bedId: string', 'assignedNurseIds: array', '--',
     '+ fetchMetadata()', '+ handleSubmit()'], 'view', 1460, 650, 380, center_attrs=True)

# ============ EDGES ============
def style(kind, ex, ey, nx, ny):
    base = ('edgeStyle=orthogonalEdgeStyle;rounded=0;html=1;jettySize=auto;orthogonalLoop=1;')
    arr = {'gen':   'endArrow=block;endFill=0;',
           'aggr':  'endArrow=diamondThin;endFill=0;',
           'assoc': 'endArrow=open;',
           'dep':   'endArrow=open;dashed=1;'}[kind]
    return base + arr + (f'exitX={ex};exitY={ey};exitDx=0;exitDy=0;'
                         f'entryX={nx};entryY={ny};entryDx=0;entryDy=0;')

def E(id_, src, tgt, kind, ex, ey, nx, ny, label=''):
    add_edge(id_, label, style(kind, ex, ey, nx, ny), src, tgt)

# Actions --|> ApiService  (hollow triangle generalization, straight up)
E('g1', 'A1', 'ApiService', 'gen', 0.5, 0, 0.11, 1)
E('g2', 'A2', 'ApiService', 'gen', 0.5, 0, 0.39, 1)
E('g3', 'A3', 'ApiService', 'gen', 0.5, 0, 0.68, 1)
E('g4', 'A4', 'ApiService', 'gen', 0.5, 0, 0.97, 1)

# Action --> Entity (straight vertical, aligned columns)
E('d1', 'A1', 'Patient', 'assoc', 0.5, 1, 0.5, 0)
E('d2', 'A2', 'Lit', 'assoc', 0.5, 1, 0.5, 0)
E('d3', 'A3', 'Infirmier', 'assoc', 0.5, 1, 0.5, 0)
E('d4', 'A4', 'Notification', 'assoc', 0.5, 1, 0.5, 0)

# Controller --|> Backend
E('gc', 'PatientController', 'Backend', 'gen', 0.5, 0, 0.5, 1)
# View o-- Controller (aggregation)
E('av', 'PatientsPage', 'PatientController', 'aggr', 0.5, 0, 0.5, 1)
# ApiService ..> Backend
E('dep', 'ApiService', 'Backend', 'dep', 1, 0.4, 0, 0.4)

# ============ ASSEMBLE ============
body = '\n        '.join(cells)
xml = f'''<mxfile host="app.diagrams.net" type="device">
  <diagram id="dcc-nurse" name="DCC - Ajouter un patient">
    <mxGraphModel dx="1400" dy="850" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1920" pageHeight="1380" math="0" shadow="0">
      <root>
        <mxCell id="0"/>
        <mxCell id="1" parent="0"/>
        {body}
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>'''

with open('DCC_AjouterPatient.drawio', 'w', encoding='utf-8') as f:
    f.write(xml)
print('Wrote DCC_AjouterPatient.drawio with', len(cells), 'cells')
