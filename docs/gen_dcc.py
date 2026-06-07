# -*- coding: utf-8 -*-
"""Generate a clean draw.io DCC (orthogonal routing, no table crossings)
   for the use case 'Surveillance temps reel des patients (Medecin)'."""
from xml.sax.saxutils import escape

cells = []

def esc(s):
    return escape(s) if s is not None else None

def add_vertex(id_, value, style, parent, x, y, w, h):
    v = f' value="{esc(value)}"' if value is not None else ''
    cells.append(
        f'<mxCell id="{id_}"{v} style="{style}" parent="{parent}" vertex="1">'
        f'<mxGeometry x="{x}" y="{y}" width="{w}" height="{h}" as="geometry"/></mxCell>'
    )

def add_edge(id_, value, style, src, tgt, points=None):
    v = f' value="{esc(value)}"' if value else ''
    pts = ''
    if points:
        inner = ''.join(f'<mxPoint x="{px}" y="{py}"/>' for px, py in points)
        pts = f'<Array as="points">{inner}</Array>'
    cells.append(
        f'<mxCell id="{id_}"{v} style="{style}" parent="1" edge="1" '
        f'source="{src}" target="{tgt}"><mxGeometry relative="1" as="geometry">{pts}'
        f'</mxGeometry></mxCell>'
    )

COLORS = {
    'facade':  ('#bdd7ee', '#2e75b6'),
    'action':  ('#c6e0b4', '#548235'),
    'service': ('#ffe699', '#bf9000'),
    'entity':  ('#fbe5d6', '#c55a11'),
    'widget':  ('#d9d2e9', '#674ea7'),
}

def class_box(id_, stereotype, name, members, kind, x, y, w):
    fill, stroke = COLORS[kind]
    header = 44
    yo = header
    body = 0
    for m in members:
        if m == '--':
            add_vertex(f'{id_}_s{yo}', '',
                f'line;strokeWidth=1;fillColor=none;align=left;verticalAlign=middle;'
                f'spacingTop=-1;spacingLeft=3;spacingRight=3;rotatable=0;labelPosition=right;'
                f'points=[];portConstraint=eastwest;strokeColor={stroke};',
                id_, 0, yo, w, 8)
            yo += 8; body += 8
        else:
            add_vertex(f'{id_}_r{yo}', m,
                'text;align=left;verticalAlign=middle;spacingLeft=6;spacingRight=4;'
                'overflow=hidden;rotatable=0;points=[[0,0.5],[1,0.5]];'
                'portConstraint=eastwest;strokeColor=none;fillColor=none;fontSize=11;',
                id_, 0, yo, w, 18)
            yo += 18; body += 18
    total = header + body + 6
    label = f'<<{stereotype}>>\n{name}'
    add_vertex(id_, label,
        f'swimlane;fontStyle=1;align=center;verticalAlign=top;childLayout=stackLayout;'
        f'horizontal=1;startSize={header};horizontalStack=0;resizeParent=1;'
        f'resizeParentMax=0;resizeLast=0;collapsible=0;marginBottom=0;'
        f'swimlaneFillColor={fill};fillColor={fill};strokeColor={stroke};fontSize=12;',
        '1', x, y, w, total)
    # move the class header cell to front of its own children: re-add not needed
    return total

def layer(id_, title, x, y, w, h, stroke):
    add_vertex(id_, title,
        f'rounded=0;dashed=1;dashPattern=8 4;fillColor=none;strokeColor={stroke};'
        f'verticalAlign=top;align=left;fontStyle=1;fontSize=15;spacingLeft=10;spacingTop=6;'
        f'fontColor={stroke};', '1', x, y, w, h)

# ============ LAYER BANDS ============
layer('L1', 'Logique Applicative', 20, 20, 1880, 200, '#2e75b6')
layer('L2', 'Logique Applicative', 20, 240, 1880, 350, '#c00000')
layer('L3', 'Logique metier', 20, 610, 1040, 900, '#bf9000')
layer('L4', 'Presentation', 1080, 610, 820, 900, '#674ea7')

# ============ L1 : FACADE ============
class_box('Backend', 'Node/Express backend', 'Flask/Python backend',
    ['--', '+ handle(route: Router): Response', '+ authenticate()'],
    'facade', 140, 60, 360)
class_box('ApiService', 'ApiService', 'Firebase SDK / ApiService',
    ['+ baseURL: string', '+ token: string', '--',
     '+ dispatch(config): Response', '+ get(url): Promise', '+ injectToken()'],
    'facade', 1380, 60, 400)

# ============ L2 : ACTIONS (right) + SERVICES (left/center) ============
class_box('AuthMiddleware', 'Action', 'AuthMiddleware',
    ['--', '+ authenticate(req)', '+ authorize(roles)'],
    'action', 140, 265, 260)
class_box('DashboardController', 'service', 'DashboardController',
    ['+ getDoctorDashboard()', '+ getMyWidgets()',
     '+ getDashboardWidgets()', '+ computeRisk(status, v)'],
    'service', 140, 445, 280)
class_box('SimulationService', 'service', 'SimulationService',
    ['+ startBedSimulation()', '+ persistSignal()',
     '+ publishManualSignal()', '+ isCriticalSignal()'],
    'service', 480, 265, 280)
class_box('SocketService', 'service', 'SocketService',
    ['+ setSocketServer()', '+ emitToRoom()', '+ emitGlobal()'],
    'service', 820, 265, 260)
class_box('AiAnalysisService', 'service', 'AiAnalysisService',
    ['+ analyzeVitals()', '+ predictRisk()'],
    'service', 820, 445, 240)
class_box('AuthStore', 'Action', 'AuthStore',
    ['+ user: User', '+ accessToken: string', '--',
     '+ login()', '+ logout()', '+ updateUser()'],
    'action', 1440, 265, 300)
class_box('useMyWidgets', 'Action', 'useMyWidgets',
    ['+ data: MyWidgetsData', '+ loading: bool', '--',
     '+ fetchData()', '+ subscribeUser()', '+ refresh()'],
    'action', 1440, 445, 300)

# ============ L3 : ENTITIES ============
class_box('Patient', 'entity', 'Patient',
    ['+ String id', '+ String firstName', '+ String lastName',
     '+ String status', '--', '+ creer()', '+ modifier()', '+ mettreAJourStatut()'],
    'entity', 140, 690, 280)
class_box('Doctor', 'entity', 'Doctor',
    ['+ String id', '+ String firstName', '+ String lastName',
     '+ String specialization', '+ String department', '--', '+ consulterPatient()'],
    'entity', 140, 950, 240)
class_box('VitalSigns', 'entity', 'VitalSigns',
    ['+ double heartRate', '+ double spO2', '+ double temperature',
     '+ double glucose', '+ DateTime timestamp', '--', '+ enregistrer()'],
    'entity', 500, 690, 260)
class_box('Bed', 'entity', 'Bed',
    ['+ String bedNumber', '+ String status', '+ Object simulator', '--',
     '+ mettreAJourSignal()'],
    'entity', 500, 950, 240)
class_box('Alert', 'entity', 'Alert',
    ['+ String type', '+ String severity', '+ String status',
     '+ String message', '--', '+ creer()', '+ acquitter()'],
    'entity', 800, 690, 240)
class_box('Prediction', 'entity', 'Prediction',
    ['+ String type', '+ double predictedValue',
     '+ double confidence', '+ int timeHorizon'],
    'entity', 800, 950, 240)
class_box('Room', 'entity', 'Room',
    ['+ String roomNumber', '+ String type'],
    'entity', 500, 1200, 240)
class_box('Floor', 'entity', 'Floor',
    ['+ int floorNumber', '+ String name'],
    'entity', 500, 1380, 240)

# ============ L4 : WIDGETS ============
class_box('LoginPage', 'widget', 'LoginPage',
    ['+ email: string', '--', '+ login()'],
    'widget', 1140, 650, 260)
class_box('DoctorDashboard', 'widget', 'DoctorDashboard',
    ['+ dashboardData: DashboardData', '+ loading: bool', '--', '+ fetchDoctorDashboard()'],
    'widget', 1440, 650, 300)
class_box('DoctorWidgets', 'widget', 'DoctorWidgets',
    ['+ data: MyWidgetsData', '--', '+ refresh()'],
    'widget', 1440, 830, 300)
class_box('LiveVitalsFeed', 'widget', 'LiveVitalsFeed',
    ['+ vitals: LiveVital[]', '+ connected: bool'],
    'widget', 1140, 830, 260)
class_box('RosterVitals', 'widget', 'RosterVitals',
    ['+ rows: RosterRow[]'],
    'widget', 1140, 1010, 260)
class_box('RiskLeaderboard', 'widget', 'RiskLeaderboard',
    ['+ rows: RiskRow[]'],
    'widget', 1140, 1190, 260)
class_box('PatientDetailPage', 'widget', 'PatientDetailPage',
    ['+ vitals: VitalRecord[]', '--', '+ subscribePatient()', '+ streamVitals()'],
    'widget', 1440, 1030, 300)

# ============ EDGE STYLES ============
def style(kind, ex, ey, nx, ny):
    base = ('edgeStyle=orthogonalEdgeStyle;rounded=0;html=1;jettySize=auto;'
            'orthogonalLoop=1;fontSize=11;labelBackgroundColor=#ffffff;')
    arr = {
        'assoc': 'endArrow=open;',
        'comp':  'endArrow=open;startArrow=diamondThin;startFill=1;startSize=12;',
        'dep':   'endArrow=open;dashed=1;',
    }[kind]
    port = (f'exitX={ex};exitY={ey};exitDx=0;exitDy=0;'
            f'entryX={nx};entryY={ny};entryDx=0;entryDy=0;')
    return base + arr + port

def E(id_, src, tgt, kind, ex, ey, nx, ny, label='', points=None):
    add_edge(id_, label, style(kind, ex, ey, nx, ny), src, tgt, points)

# ---- entity relations (clean ports + lanes) ----
E('e1', 'Doctor', 'Patient', 'assoc', 0.5, 0, 0.5, 1, 'gere  1 -> 0..*')
E('e2', 'Patient', 'VitalSigns', 'comp', 1, 0.5, 0, 0.5, 'contient  1 -> 0..*')
E('e3', 'Patient', 'Bed', 'assoc', 1, 0.7, 0, 0.3, 'occupe  1', [(460, 822), (460, 982)])
E('e4', 'Bed', 'VitalSigns', 'comp', 0.5, 0, 0.5, 1, 'produit')
E('e5', 'Patient', 'Alert', 'assoc', 1, 0.12, 0.2, 0, 'declenche  0..*', [(455, 665), (848, 665)])
E('e6', 'Patient', 'Prediction', 'assoc', 1, 0.85, 0.3, 1, 'possede  0..*', [(455, 1095), (872, 1095)])
E('e7', 'Room', 'Bed', 'comp', 0.5, 0, 0.5, 1, 'contient')
E('e8', 'Floor', 'Room', 'comp', 0.5, 0, 0.5, 1, 'contient')

# ---- service -> entity ----
E('s1', 'DashboardController', 'Patient', 'dep', 0.5, 1, 0.5, 0, 'lit')
E('s2', 'SimulationService', 'VitalSigns', 'dep', 0.5, 1, 0.5, 0, 'ecrit')
E('s3', 'SimulationService', 'Alert', 'dep', 0.5, 1, 0.3, 0, 'cree', [(620, 645), (848, 645)])
E('s4', 'DashboardController', 'AiAnalysisService', 'dep', 1, 0.5, 0, 0.5, 'utilise')
E('s5', 'SimulationService', 'SocketService', 'assoc', 1, 0.5, 0, 0.5, 'emit')

# ---- facade / backend chain ----
E('f1', 'ApiService', 'Backend', 'assoc', 0, 0.3, 1, 0.3, 'HTTP')
E('f2', 'Backend', 'AuthMiddleware', 'assoc', 0.3, 1, 0.3, 0)
E('f3', 'AuthMiddleware', 'DashboardController', 'assoc', 0.5, 1, 0.5, 0)
E('f4', 'ApiService', 'AuthStore', 'dep', 0.5, 1, 0.5, 0, 'token')

# ---- presentation -> application ----
E('p1', 'DoctorWidgets', 'useMyWidgets', 'dep', 0.5, 0, 0.5, 1, 'use')
E('p2', 'DoctorWidgets', 'LiveVitalsFeed', 'comp', 0, 0.3, 1, 0.3)
E('p3', 'DoctorWidgets', 'RosterVitals', 'comp', 0, 0.6, 1, 0.3, '', [(1420, 1042)])
E('p4', 'DoctorWidgets', 'RiskLeaderboard', 'comp', 0, 0.85, 1, 0.3, '', [(1420, 1222)])
E('p5', 'DoctorDashboard', 'ApiService', 'dep', 1, 0.3, 1, 0.6, 'get', [(1815, 690), (1815, 180)])
E('p6', 'useMyWidgets', 'ApiService', 'dep', 1, 0.4, 1, 0.4, 'get', [(1845, 510), (1845, 150)])
E('p7', 'LoginPage', 'ApiService', 'dep', 0.5, 0, 0, 0.6, 'login', [(1270, 150)])
E('p8', 'PatientDetailPage', 'ApiService', 'dep', 1, 0.2, 1, 0.2, 'get', [(1870, 1040), (1870, 110)])
E('p9', 'PatientDetailPage', 'SocketService', 'dep', 0, 0.5, 1, 0.6, 'live', [(1110, 1085), (1110, 335)])
E('p10', 'useMyWidgets', 'SocketService', 'dep', 0, 0.6, 1, 0.4, 'subscribe', [(1125, 535), (1125, 310)])

# ============ ASSEMBLE ============
body = '\n        '.join(cells)
xml = f'''<mxfile host="app.diagrams.net" type="device">
  <diagram id="dcc" name="DCC - Surveillance temps reel">
    <mxGraphModel dx="1400" dy="850" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1960" pageHeight="1560" math="0" shadow="0">
      <root>
        <mxCell id="0"/>
        <mxCell id="1" parent="0"/>
        {body}
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>'''

with open('DCC_Surveillance_TempsReel.drawio', 'w', encoding='utf-8') as f:
    f.write(xml)
print('Wrote DCC_Surveillance_TempsReel.drawio with', len(cells), 'cells')
